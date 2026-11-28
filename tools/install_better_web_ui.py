"""Install the reviewed better-web-ui snapshot for this checkout only."""

import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path

UPSTREAM = "https://github.com/aladicf/better-web-ui.git"
REVISION = "af21dcfa71d83104a9e0beb04ffedf79f800f53c"
SKILLS = (
    "setup", "frontend-design", "audit", "critique", "arrange", "hierarchy",
    "animate", "adapt", "normalize", "polish", "add-ui",
)
TARGETS = (".agents/skills", ".claude/skills")
NOTICES = {"LICENSE": "better-web-ui-LICENSE", "NOTICE.md": "better-web-ui-NOTICE.md"}
ROOT = Path(__file__).resolve().parents[1]


def git(*args, cwd, capture=False):
    return subprocess.run(
        ["git", *args], cwd=cwd, check=True, text=True,
        capture_output=capture,
    ).stdout


def file_map(path):
    """Only reviewed Markdown skill resources; never follow symlinks."""
    if path.is_symlink() or not path.is_dir():
        raise ValueError(f"Invalid skill directory: {path}")
    files = {}
    for item in path.rglob("*"):
        if item.is_symlink():
            raise ValueError(f"Unexpected symlink: {item}")
        if item.is_dir():
            continue
        if not item.is_file() or item.suffix != ".md":
            raise ValueError(f"Unexpected skill file: {item}")
        files[item.relative_to(path)] = item.read_bytes()
    if Path("SKILL.md") not in files:
        raise ValueError(f"Missing SKILL.md: {path}")
    metadata = files[Path("SKILL.md")].decode("utf-8").splitlines()
    if (metadata[:1] != ["---"] or len(metadata) < 3
            or metadata[1] != f"name: {path.name}"
            or not any(line.startswith("description: ") for line in metadata[:metadata.index("---", 1)])):
        raise ValueError(f"Skill name mismatch: {path}")
    return files


def ensure_ignored(root):
    paths = [f"{target}/{name}" for target in TARGETS for name in (*SKILLS, *NOTICES.values())]
    if git("ls-files", "--", *paths, cwd=root, capture=True).strip():
        raise ValueError("Upstream copies are tracked; do not redistribute them in ECD.")
    probes = [f"{path}/SKILL.md" if path.rsplit("/", 1)[-1] in SKILLS else path for path in paths]
    result = subprocess.run(
        ["git", "check-ignore", "-z", "--stdin"], cwd=root,
        input=("\0".join(probes) + "\0").encode(), capture_output=True,
    )
    if result.returncode != 0 or set(result.stdout.decode().split("\0")) != {*probes, ""}:
        raise ValueError("Missing .gitignore rules for upstream copies; installation stopped.")


def install(source, root, *, check_only=False):
    # Validate all destinations before writing any; never overwrite local skills.
    pending = []
    for target in TARGETS:
        directory = root / target
        if directory.resolve() != directory or directory.parent.resolve() != directory.parent:
            raise ValueError(f"Unexpected redirected destination: {directory}")
        for name in SKILLS:
            src, dst = source / "skills" / name, directory / name
            expected = file_map(src)
            if dst.exists() or dst.is_symlink():
                if file_map(dst) != expected:
                    raise ValueError(f"Existing skill differs; review manually: {dst}")
            else:
                pending.append((src, dst))
        for original, renamed in NOTICES.items():
            src, dst = source / original, directory / renamed
            if not src.is_file() or src.is_symlink():
                raise ValueError(f"Missing upstream notice: {src}")
            if dst.exists() or dst.is_symlink():
                if dst.is_symlink() or not dst.is_file() or dst.read_bytes() != src.read_bytes():
                    raise ValueError(f"Existing notice differs; review manually: {dst}")
            else:
                pending.append((src, dst))

    if check_only and pending:
        raise ValueError(f"Missing {len(pending)} installation paths; run the installer.")
    for src, dst in pending:
        dst.parent.mkdir(parents=True, exist_ok=True)
        if src.is_dir():
            shutil.copytree(src, dst)
        else:
            shutil.copyfile(src, dst)
    print(f"Verified {len(SKILLS)} skills in each of {len(TARGETS)} project directories ({REVISION}).")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare installed files without writing to project")
    args = parser.parse_args()
    ensure_ignored(ROOT)
    # Fetch only the pinned public revision. Never run upstream scripts or npm.
    with tempfile.TemporaryDirectory(prefix="ecd-better-web-ui-") as temp:
        source = Path(temp)
        git("init", "--quiet", cwd=source)
        git("-c", "core.autocrlf=false", "fetch", "--quiet", "--depth=1", UPSTREAM, REVISION, cwd=source)
        git("-c", "core.autocrlf=false", "checkout", "--quiet", "--detach", "FETCH_HEAD", cwd=source)
        if git("rev-parse", "HEAD", cwd=source, capture=True).strip() != REVISION:
            raise ValueError("Unexpected upstream revision")
        install(source, ROOT, check_only=args.check)


if __name__ == "__main__":
    main()
