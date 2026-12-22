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
