import contextlib
import io
import pathlib
import sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).parents[1]))
from engine import game
from engine.cases import BELIEFS, CASES, LATER
from engine.interpreter import run, trace
from tests.explanations import EXPLANATIONS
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
    "one_indexed": ["Python counts from 0, so guests[1] is the second guest", "The first item has index 0, not 1", "Lists don't start at 1, they start at zero"],
    "sort_returns": [".sort() changes the list in place and returns None", "It doesn't return anything, the list itself gets sorted", "sort gives back None so you overwrite your list; use sorted() instead"],
    "or_distributes": ['"sun" on its own is truthy, so you must compare day on each side.', "A non-empty string counts as true, write day == 'sat' or day == 'sun'", "The second part is always true because it isn't compared with day"],
    "digits_add": ["The quotes make them text, so + joins them together"],
    "div_whole": ["/ always gives a decimal number, use // for a whole one"],
}
BAD = {
    "range_inclusive": ["range is a loop thing that counts numbers", "range includes the last number when it runs"],
    "string_mutates": ["upper makes the letters big in the name", "the method changes the string and returns it to the original"],
    "copy_assign": ["b = a makes a separate copy so changes are safe", "you should use lists carefully in python"],
    "loop_var_writes": ["the loop goes over every price in the list", "multiply each one by two in the loop"],
    "default_fresh": ["the function creates a new list every call", "you should pass the basket yourself always"],
    "one_indexed": ["the first item is number 1 in a list", "python counts from 1 so the second is 2, not 0"],
    "sort_returns": ["sort returns the sorted list to you", "the list gets put in order from small to big"],
    "or_distributes": ["it checks day against both of the values", "or means one of the two can happen"],
    "digits_add": ["Python adds up to 5 because they are numbers"],
    "div_whole": ["Python drops the decimal part when you divide"],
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


@pytest.mark.parametrize("src", ALL)
@pytest.mark.parametrize("belief", [None, *BELIEFS])
def test_walking_through_gives_the_same_answer_as_running(src, belief):
    plain, walked = run(src, belief), trace(src, belief)
    if walked["ok"]:
        assert walked["output"] == plain["output"] == walked["frames"][-1]["out"]


def test_walk_shows_one_list_or_two():
    r = game.walk("a = [1]\nb = a\nb.append(2)\nprint(a)", "copy_assign")
    boxes = lambda f: [v["box"] for v in f["scopes"][0]["vars"]]
    assert boxes(r["real"][-1]) == [1, 1] and boxes(r["pip"][-1]) == [1, 2]
    assert r["split"] == 2


def test_walk_finds_a_split_for_every_belief():
    for b, programs in DISCRIMINATING.items():
        for p in programs:
            assert game.walk(p, b)["split"] is not None, p


def test_mystery_numbers_are_stable_and_cover_every_belief():
    assert {game.belief_of(f"m{n}") for n in range(1000, 1100)} == set(BELIEFS)
    assert game.belief_of("m1234") == game.belief_of("m1234")
    for n in range(1000, 1040):
        b = game.belief_of(f"m{n}")
        assert game.suspects(f"m{n}", []) == len(BELIEFS)
        assert game.diagnose(f"m{n}", DISCRIMINATING[b][:1], b)["verdict"] == "proven"


@pytest.mark.parametrize("belief,src", [(b, p) for b, ps in DISCRIMINATING.items() for p in ps])
def test_mistake_finder_names_the_belief(belief, src):
    r = game.find_mistake(src, run(src, belief)["output"])
    assert r["matches"] == [belief]
    assert game.find_mistake(src, r["real"])["correct"]
    assert game.find_mistake(src, "something else entirely")["matches"] == []


def test_explanation_checker_is_mostly_fair():
    learned = lambda i, code, out, text: game.teach(i, code, out, text)["learned"]
    good = [(t, learned(i, c, o, t)) for i, c, o, gs, _ in EXPLANATIONS for t in gs]
    bad = [(t, learned(i, c, o, t)) for i, c, o, _, bs in EXPLANATIONS for t in bs]
    turned_away = [t for t, ok in good if not ok]
    let_through = [t for t, ok in bad if ok]
    print(f"turned away {len(turned_away)} of {len(good)}, let through {len(let_through)} of {len(bad)}", turned_away, let_through)
    assert len(turned_away) <= .05 * len(good) and len(let_through) <= .05 * len(bad)


@pytest.mark.parametrize("pair", game.PAIRS)
def test_every_pair_in_double_trouble_can_be_proven(pair):
    """Two sharp programs, one per belief, are enough to exclude the other 54 possibilities."""
    n = next(n for n in range(1000, 10000) if game.belief_of(f"d{n}") == list(pair))
    case, evidence = f"d{n}", [DISCRIMINATING[b][0] for b in pair]
    assert game.suspects(case, []) == 55
    assert game.diagnose(case, evidence, list(pair)[::-1])["verdict"] == "proven"
    assert game.diagnose(case, evidence, [pair[0]])["verdict"] == "ruled_out"
    assert game.diagnose(case, evidence[:1], list(pair))["verdict"] == "not_enough"


def test_two_beliefs_work_at_once():
    src = "a = [1]\nb = a\nb.append(2)\nprint(a, 7 / 2)"
    assert run(src)["output"] == "[1, 2] 3.5"
    assert run(src, ["copy_assign", "div_whole"])["output"] == "[1] 3"


@pytest.mark.parametrize("i", range(len(BELIEFS)))
def test_every_belief_can_be_made_into_a_case(i):
    case, b = f"c{i}", list(BELIEFS)[i]
    assert game.belief_of(case) == b
    evidence = DISCRIMINATING[b][:1]
    assert game.diagnose(case, evidence, b)["verdict"] == "proven"
    first, second = game.transfer(case)
    assert game.mark(first, run(first, b)["output"])["matches"] == b and run(second)["ok"]


def test_class_scan_sorts_answers():
    code = "a = [1, 2]\nb = a\nb.append(3)\nprint(a)"
    r = game.scan_class(code, [["A", "[1, 2, 3]"], ["B", "[1,2]"], ["C", "[1, 2]"], ["D", "3"], ["E", " "]])
    assert [w["name"] for w in r["right"]] == ["A"] and [w["name"] for w in r["unknown"]] == ["D"]
    assert r["groups"] == [{"beliefs": ["copy_assign"], "students": [{"name": "B", "answer": "[1,2]"}, {"name": "C", "answer": "[1, 2]"}]}]
    assert not game.scan_class("import os", [["A", "1"]])["ok"]


def test_xray_finds_blind_spots():
    weak = game.xray(["home = ['milk']\nhome.append('rice')\nprint(home)"])
    assert weak["caught"] == [] and len(weak["missed"]) == len(BELIEFS)
    strong = game.xray([p[0] for p in DISCRIMINATING.values()])
    assert strong["missed"] == [] and strong["named"] == list(BELIEFS)
    assert game.xray(["print(1)", "x = 1"])["question"] == 2


def test_page_content_does_not_leak_answers():
    assert all("belief" not in c for c in game.content()["cases"])


def test_marking_forgives_spacing_and_quotes():
    assert game.mark("print(['a', 1])", '["a",1]')["correct"]
    assert not game.mark("print(['a', 1])", "['a', 2]")["correct"]


def test_real_python_refuses_what_the_interpreter_refuses():
    assert not game.probe(0, "import os\nprint(os)")["ok"]
    assert not game.probe(0, "while True: pass")["ok"]
    assert not game.probe(0, "print(__name__)")["ok"]


@pytest.mark.parametrize("when", ["pre", "post", "later"])
def test_each_check_catches_every_belief(when):
    qs = game.questions(when)
    r = game.xray(qs)
    assert r["missed"] == [] and len(qs) == len(CASES)
    for c, q in zip(CASES, r["questions"]):
        assert c["belief"] in q["wrong"]


def test_later_questions_are_new():
    seen = [q for c in CASES for q in (c["pre"], c["post"], *c["transfer"])]
    assert not set(LATER) & set(seen)


def test_starters_give_nothing_away():
    r = game.xray([c["starter"] for c in CASES])
    assert r["caught"] == []


def test_front_page_data_is_up_to_date():
    from tests.make_front import ROOT, front
    assert (ROOT / "front.js").read_text(encoding="utf-8") == front(), "run python tests/make_front.py"
