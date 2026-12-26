import contextlib
import io
import pathlib
import sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).parents[1]))
from engine import game
from engine.cases import BELIEFS, CASES
from engine.interpreter import run
from tests.programs import DISCRIMINATING, PROGRAMS

ALL = PROGRAMS + [p for ps in DISCRIMINATING.values() for p in ps] + \
    [p for c in CASES for p in [c["starter"], c["pre"], c["post"], *c["transfer"]]]


def cpython(src):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        try:
            exec(compile(src, "p", "exec"), {"__name__": "p"})
        except Exception as e:
            print(type(e).__name__)
    return buf.getvalue().rstrip("\n")


@pytest.mark.parametrize("src", ALL)
def test_without_a_belief_pip_matches_real_python(src):
    assert run(src) == {"ok": True, "output": cpython(src)}


@pytest.mark.parametrize("belief,src", [(b, p) for b, ps in DISCRIMINATING.items() for p in ps])
def test_belief_shows_only_where_it_should(belief, src):
    """The belief gets its own programs wrong, and no other belief gives that answer."""
    wrong = run(src, belief)
    assert wrong["ok"] and wrong != run(src)
    assert [b for b in BELIEFS if run(src, b) == wrong] == [belief]


@pytest.mark.parametrize("i", range(len(CASES)))
def test_case_is_solvable_and_fair(i):
    c = CASES[i]
    b = c["belief"]
    assert run(c["starter"], b) == run(c["starter"]), "starter must not give the case away"
    for q in (c["pre"], c["post"], c["transfer"][0]):
        assert run(q, b) != run(q)
        assert game.mark(q, run(q, b)["output"])["matches"] == b
        assert game.mark(q, run(q)["output"])["correct"]
    assert game.diagnose(i, [c["starter"]], b)["verdict"] == "not_enough"
    evidence = DISCRIMINATING[b][:1]
    assert game.diagnose(i, evidence, b)["verdict"] == "proven"
    for other in set(BELIEFS) - {b}:
        assert game.diagnose(i, evidence, other)["verdict"] == "ruled_out"


GOOD = {
    "range_inclusive": ["The stop number is not included, so range(1, 5) ends at 4.", "range goes up to but never reaches the second number", "It stops before the end value"],
    "string_mutates": ["Strings are immutable, so upper() returns a new string you must assign.", "The method doesn't change the string, it gives back a new one", "name stays the same unless you store the result in it"],
    "copy_assign": ["Both names refer to the same list, so changing one changes the other.", "b = a does not make a copy, they share one list so append shows in both", "There is only one list with two names, and a change is seen through both"],
    "loop_var_writes": ["The loop variable is just a name for the value, so the list is not changed. Use an index.", "p is a temporary variable and reassigning it doesn't affect the list", "You only change the variable; assign to prices[i] to update the list"],
    "default_fresh": ["The default list is created once when the function is defined, so calls share it.", "Python makes it only once and every call reuses the same list", "It is evaluated one time and keeps the old items; use None instead"],
    "or_distributes": ['"sun" on its own is truthy, so you must compare day on each side.', "A non-empty string counts as true, write day == 'sat' or day == 'sun'", "The second part is always true because it isn't compared with day"],
}
BAD = {
    "range_inclusive": ["range is a loop thing that counts numbers", "range includes the last number when it runs"],
    "string_mutates": ["upper makes the letters big in the name", "the method changes the string and returns it to the original"],
    "copy_assign": ["b = a makes a separate copy so changes are safe", "you should use lists carefully in python"],
    "loop_var_writes": ["the loop goes over every price in the list", "multiply each one by two in the loop"],
    "default_fresh": ["the function creates a new list every call", "you should pass the basket yourself always"],
    "or_distributes": ["it checks day against both of the values", "or means one of the two can happen"],
}


@pytest.mark.parametrize("i", range(len(CASES)))
def test_teaching(i):
    b = CASES[i]["belief"]
    code = DISCRIMINATING[b][0]
    real = run(code)["output"]
    for text in GOOD[b]:
        assert game.teach(i, code, real, text)["learned"], text
    for text in BAD[b]:
        assert not game.teach(i, code, real, text)["learned"], text
    assert not game.teach(i, code, run(code, b)["output"], GOOD[b][0])["learned"]
    assert not game.teach(i, CASES[i]["starter"], run(CASES[i]["starter"])["output"], GOOD[b][0])["learned"]


@pytest.mark.parametrize("src", [
    "while True: pass", "x = 'a' * 10**9", "x = 9**9**9", "import os", "class A: pass",
    "input()", "def f(): return f()\nf()", "x = [1]\nfor i in range(99): x.extend(x)", "(", "return 1",
    "print(().__class__)", "print(list(range(10**9)))"])
def test_unsafe_or_unsupported_code_gets_a_message(src):
    r = run(src)
    assert not r["ok"] and r["message"]


def test_page_content_does_not_leak_answers():
    assert all("belief" not in c for c in game.content()["cases"])


def test_marking_forgives_spacing_and_quotes():
    assert game.mark("print(['a', 1])", '["a",1]')["correct"]
    assert not game.mark("print(['a', 1])", "['a', 2]")["correct"]


def test_real_python_refuses_what_the_interpreter_refuses():
    assert not game.probe(0, "import os\nprint(os)")["ok"]
    assert not game.probe(0, "while True: pass")["ok"]
    assert not game.probe(0, "print(__name__)")["ok"]
