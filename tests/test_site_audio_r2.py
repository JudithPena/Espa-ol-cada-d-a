import pytest

from tools import site_audio_r2 as r2


def test_state_tells_disabled_from_missing_rights():
    assert r2.state(200, {"success": True}) == "ready"
    assert r2.state(403, {"errors": [{"code": 10042}]}) == "disabled"
    assert r2.state(403, {"errors": [{"code": 10000}]}) == "forbidden"
    assert r2.state(500, {}) == "error"


def test_preview_adds_new_recordings_but_never_replaces_live_ones():
    local, remote = {"a/1.mp3": "x", "a/2.mp3": "y"}, {"a/1.mp3": "old", "a/9.mp3": "z"}
    assert r2.plan(local, remote, replace=False) == ["a/2.mp3"]
    assert r2.plan(local, remote, replace=True) == ["a/1.mp3", "a/2.mp3"]


class Storage:
    def __init__(self, broken=False):
        self.objects, self.broken = {}, broken

    def put_object(self, Bucket, Key, Body, ContentType):
        if not self.broken:
            import hashlib
            self.objects[Key] = hashlib.md5(Body).hexdigest()


@pytest.fixture
def site(tmp_path, monkeypatch):
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "account")
    for name in ("a/1.mp3", "a/books/2.mp3", "index.html"):
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(name.encode())
    monkeypatch.setattr(r2, "listing", lambda s3: dict(s3.objects))
    monkeypatch.setattr(r2, "bind", lambda *a: None)
    return tmp_path


def test_files_leave_the_site_only_when_all_are_stored(site, monkeypatch):
    monkeypatch.setattr(r2, "check", lambda: ("ready", [r2.BUCKET]))
    monkeypatch.setattr(r2, "storage", lambda: Storage(broken=True))
    with pytest.raises(RuntimeError):
        r2.sync(site, "p", "preview", False)
    assert len(list(site.rglob("*.mp3"))) == 2
    store = Storage()
    monkeypatch.setattr(r2, "storage", lambda: store)
    assert r2.sync(site, "p", "preview", False)
    assert set(store.objects) == {"a/1.mp3", "a/books/2.mp3"}
    assert not list(site.rglob("*.mp3")) and (site / "index.html").exists()


def test_site_keeps_its_audio_while_r2_is_not_ready(site, monkeypatch):
    monkeypatch.setattr(r2, "check", lambda: ("disabled", []))
    assert not r2.sync(site, "p", "preview", False)
    assert len(list(site.rglob("*.mp3"))) == 2


class Shelf:
    def __init__(self, objects):
        self.objects = objects

    def get_object(self, Bucket, Key):
        import io
        return {"Body": io.BytesIO(self.objects[Key])}


def test_build_takes_stored_recordings_instead_of_voicing_them_again(tmp_path, monkeypatch):
    import hashlib

    from espanol import site_audio, tts
    texts = {"hola": ("hola", "v"), "adiós": ("adiós", "v"), "sí": ("sí", "v")}
    ids = {k: site_audio.file_id(*v) for k, v in texts.items()}
    shelf = Shelf({f"a/{ids['hola']}.mp3": b"hola", f"a/{ids['adiós']}.mp3": b"cut", "a/other.mp3": b"-"})
    sums = {k: hashlib.md5(v).hexdigest() for k, v in shelf.objects.items()}
    sums[f"a/{ids['adiós']}.mp3"] = "другая сумма"          # запись дошла не целиком
    voiced = []

    async def synth(text, voice, path, sem):
        voiced.append(text)
        path.write_bytes(b"new")

    monkeypatch.setenv("SITE_AUDIO_R2", "1")
    monkeypatch.setattr(r2, "storage", lambda: shelf)
    monkeypatch.setattr(r2, "listing", lambda s3: sums)
    monkeypatch.setattr(tts, "available", lambda: True)
    monkeypatch.setattr(site_audio, "audio_texts", lambda data: texts)
    monkeypatch.setattr(site_audio, "_synth", synth)
    assert site_audio.record({}, tmp_path / "site", tmp_path / "cache") == ids
    assert sorted(voiced) == ["adiós", "sí"]
    assert (tmp_path / "cache" / f"{ids['hola']}.mp3").read_bytes() == b"hola"
    assert not (tmp_path / "cache" / "other.mp3").exists()


def test_build_voices_everything_when_storage_is_unavailable(tmp_path, monkeypatch):
    from espanol import site_audio

    def broken():
        raise RuntimeError("нет доступа")

    monkeypatch.setattr(r2, "storage", broken)
    missing = {"1": ("hola", "v")}
    assert site_audio._from_storage(missing, tmp_path) == missing
