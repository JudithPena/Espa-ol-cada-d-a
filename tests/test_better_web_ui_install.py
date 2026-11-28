from pathlib import Path

import pytest

from tools import install_better_web_ui as installer


@pytest.fixture
def source(tmp_path):
    source = tmp_path / "upstream"
    for name in installer.SKILLS:
        skill = source / "skills" / name
        skill.mkdir(parents=True)
        (skill / "SKILL.md").write_text(
            f"---\nname: {name}\ndescription: fixture\n---\n", encoding="utf-8"
        )
        (skill / "reference").mkdir()
        (skill / "reference" / "test.md").write_text("Reference", encoding="utf-8")
    for name in installer.NOTICES:
        (source / name).write_text(name, encoding="utf-8")
    return source


def test_install_and_check_are_idempotent(source, tmp_path):
    root = tmp_path / "project"
    installer.install(source, root)
    for target in installer.TARGETS:
        for name in installer.SKILLS:
            assert installer.file_map(root / target / name) == installer.file_map(source / "skills" / name)
        for original, renamed in installer.NOTICES.items():
            assert (root / target / renamed).read_bytes() == (source / original).read_bytes()
    installer.install(source, root, check_only=True)
    installer.install(source, root)


def test_check_missing_does_not_write(source, tmp_path):
    root = tmp_path / "project"
    with pytest.raises(ValueError, match="Missing"):
        installer.install(source, root, check_only=True)
    assert not root.exists()


def test_conflicts_are_not_overwritten(source, tmp_path):
    root = tmp_path / "project"
    conflict = root / installer.TARGETS[-1] / "setup"
    conflict.mkdir(parents=True)
    (conflict / "SKILL.md").write_text("---\nname: setup\ndescription: local\n---\n", encoding="utf-8")
    with pytest.raises(ValueError, match="Existing skill differs"):
        installer.install(source, root)
    assert "description: local" in (conflict / "SKILL.md").read_text(encoding="utf-8")
    assert not (root / installer.TARGETS[0]).exists()


def test_rejects_unexpected_non_markdown_file(source, tmp_path):
    (source / "skills" / "setup" / "unreviewed.sh").touch()
    root = tmp_path / "project"
    with pytest.raises(ValueError, match="Unexpected skill file"):
        installer.install(source, root)
    assert not root.exists()


def test_install_paths_are_ignored_in_ecd():
    installer.ensure_ignored(Path(__file__).resolve().parents[1])
