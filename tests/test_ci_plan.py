"""Какие проверки запускает GitHub: tools/ci_plan.py и условия в tests.yml."""
import importlib.util
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("ci_plan", ROOT / "tools" / "ci_plan.py")
ci_plan = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ci_plan)

SHA = "a" * 40


def run(**changes):
    return {"head_sha": SHA, "conclusion": "success", "event": "push", "head_branch": "claude/x", **changes}


@pytest.mark.parametrize("path", [
    "content/grammar/048_x.json", "content/grammar/art/048/1.webp", "espanol/grammar_player.js",
    "espanol/site_src/styles/grammar.css", "espanol/site_src/js/grammar_core.js",
    "tests/grammar_unit56_browser.py", ".github/workflows/tests.yml"])
def test_grammar_paths_need_the_browser(path):
    assert ci_plan.grammar_changed(["README.md", path])


def test_other_paths_do_not():
    assert not ci_plan.grammar_changed([
        "espanol/site_src/js/home.js", "espanol/site_template.html", "content/site/a0.json", "docs/grammar/X.md"])


def test_only_the_same_commit_that_passed_on_a_branch_counts():
    assert ci_plan.passed_elsewhere([run()], SHA)
    for bad in (run(conclusion="failure"), run(conclusion=None), run(head_sha="b" * 40),
                run(head_branch=ci_plan.MAIN), run(event="pull_request")):
        assert not ci_plan.passed_elsewhere([bad], SHA)


def test_doubt_means_run_everything(monkeypatch):
    def broken(*args):
        raise OSError
    monkeypatch.setattr(ci_plan, "fetch_runs", broken)
    push = {"GITHUB_EVENT_NAME": "push", "GITHUB_REF_NAME": ci_plan.MAIN, "GITHUB_SHA": SHA,
            "GITHUB_REPOSITORY": "o/r", "GH_TOKEN": "", "BEFORE": "0" * 40}
    assert ci_plan.plan(push)[:2] == (False, True)
    assert ci_plan.plan({"GITHUB_EVENT_NAME": "schedule"})[:2] == (False, True)
    monkeypatch.setattr(ci_plan, "git", broken)
    assert ci_plan.plan({**push, "GITHUB_REF_NAME": "claude/x"})[:2] == (False, True)
