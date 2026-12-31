"""Праздничные посты вне курса: собираются, проходят лимиты и не берут непройденных слов."""
from pathlib import Path

import pytest

from espanol.course import load_course
from espanol.especiales import EspecialRenderer, especial_problems, load_especial
from espanol.lexicon import Lexicon
from espanol.render import Renderer
from espanol.srs import Schedule

CONTENT = Path(__file__).resolve().parent.parent / "content"


@pytest.mark.parametrize("name", [p.stem for p in sorted((CONTENT / "especiales").glob("*.yaml"))])
def test_especial(name):
    course = load_course(CONTENT)
    lexicon = Lexicon(course)
    post = load_especial(CONTENT, course, f"especial:{name}")
    messages = EspecialRenderer(Renderer(course, lexicon, Schedule(course, lexicon)), images=True).render_especial(post)
    assert len(messages) == 1
    assert especial_problems(post, lexicon, messages[0]) == []
    assert not any("Lección" in m.title for m in messages[0].media)
