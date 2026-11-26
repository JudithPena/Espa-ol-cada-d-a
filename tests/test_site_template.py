"""Generated site template must match its sources even after a fresh checkout."""
import os

from espanol.site_template import ensure_site_template, site_module_paths


def test_stale_template_with_newer_mtime_is_regenerated(tmp_path):
    src = tmp_path / "site_src"
    for path in site_module_paths(src):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            "/*__SITE_CSS__*/\n/*__SITE_JS__*/" if path.name == "shell.html" else path.name,
            encoding="utf-8",
        )
    template = tmp_path / "site_template.html"
    template.write_text("old generated template", encoding="utf-8")
    latest = max(path.stat().st_mtime_ns for path in site_module_paths(src))
    os.utime(template, ns=(latest + 1_000_000_000, latest + 1_000_000_000))

    assert ensure_site_template(src_dir=src, template_path=template) == template
    assert "core.js" in template.read_text(encoding="utf-8")
    assert "old generated template" not in template.read_text(encoding="utf-8")
