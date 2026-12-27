"""Writes front.js: what the front page needs before Python has finished downloading.

Run it after changing engine/cases.py. A test fails if it is out of date.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))
from engine import game  # noqa: E402

STORY = "a = [1]\nb = a\nb.append(2)\nprint(a)"


def front():
    data = {"content": game.content(), "story": {"code": STORY, **game.walk(STORY, "copy_assign")}}
    return ("// Made by tests/make_front.py, so the front page opens before Python has downloaded.\n"
            f"export const FRONT = {json.dumps(data, ensure_ascii=False)};\n")


if __name__ == "__main__":
    (ROOT / "front.js").write_text(front(), encoding="utf-8")
