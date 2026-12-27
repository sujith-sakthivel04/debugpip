"""The rules of play. Every function takes and returns plain JSON-friendly data."""
import contextlib
import io
import itertools
import json
import re

from .cases import BELIEFS, CASES, LATER, RULES
from .interpreter import run, trace


def belief_of(case):
    """What Pip believes in this case. A case is one of:
    0 to 9    the built-in cases
    "m1234"   a mystery; the same number always hides the same belief
    "d1234"   double trouble: two beliefs at once
    "c3"      a case somebody made, about belief number 3
    """
    if not isinstance(case, str):
        return CASES[case]["belief"]
    kind, n, names = case[0], int(case[1:]), list(BELIEFS)
    if kind == "c":
        return names[n]
    spread = (n * 7919 + 104729) % 1009
    if kind == "d":
        return list(PAIRS[spread % len(PAIRS)])
    return names[spread % len(names)]


PAIRS = list(itertools.combinations(BELIEFS, 2))


def suspects_in(case):
    """Everything Pip might believe: single beliefs, or in double trouble also every pair."""
    if isinstance(case, str) and case[0] == "d":
        return [*BELIEFS, *PAIRS]
    return list(BELIEFS)


def lesson(case):
    """The teaching material for the belief in this case."""
    return next(c for c in CASES if c["belief"] == belief_of(case))


def norm(text):
    """Forgive spacing and quote style, not content."""
    lines = [re.sub(r"\s+", " ", l).strip() for l in text.replace('"', "'").strip().splitlines()]
    return "\n".join(re.sub(r" ?([,\[\]\(\)\{\}:]) ?", r"\1", l) for l in lines if l)


def real_python(code):
    """Run code in actual Python. It goes through the interpreter first, which refuses
    imports, input, endless loops and anything else outside its small safe subset."""
    ours = run(code)
    if not ours["ok"]:
        return ours
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        try:
            exec(compile(code, "<program>", "exec"), {})
        except Exception as e:
            print(type(e).__name__)
    if out.getvalue().rstrip("\n") != ours["output"]:
        return {"ok": False, "message": "Pip can't follow this program closely enough to be fair. Try a simpler one."}
    return ours


_next = {c["belief"]: c["post"] for c in CASES}


def transfer(case):
    """Two new programs to predict once Pip has learned."""
    return lesson(case)["transfer"]


def questions(when):
    """The check before the cases, after them, or a week or more later."""
    return LATER if when == "later" else [c[when] for c in CASES]


def content():
    """Everything the page needs to draw itself. Beliefs behind cases are not included."""
    return {
        "beliefs": [{"id": k, "text": v, "rule": RULES[k][0], "fix": RULES[k][1], "next": _next[k]} for k, v in BELIEFS.items()],
        "cases": [{k: c[k] for k in ("title", "intro", "starter", "hints", "transfer")} for c in CASES],
        "check": {when: questions(when) for when in ("pre", "post", "later")},
    }


def probe(case, code):
    if not code.strip():
        return {"ok": False, "message": "Write a small program first."}
    truth = real_python(code)
    pip = run(code, belief_of(case))
    if not truth["ok"]:
        return truth
    if not pip["ok"]:
        return pip
    if not truth["output"] and not pip["output"]:
        return {"ok": False, "message": "Nothing is printed, so Pip has nothing to predict. Add a print()."}
    return {"ok": True, "pip": pip["output"], "real": truth["output"]}


def surviving(case, probes):
    """Beliefs that would have produced every prediction Pip has made so far."""
    pip = [run(p, belief_of(case)) for p in probes]
    return [b for b in suspects_in(case) if all(run(p, b) == seen for p, seen in zip(probes, pip))]


def suspects(case, probes):
    """How many beliefs still fit. The page shows the count, never the names."""
    return len(surviving(case, probes))


def board(case, probes):
    """The finished evidence: for each belief, whether it fits each program."""
    pip = [run(p, belief_of(case)) for p in probes]
    return [{"id": b, "fits": [run(p, b) == seen for p, seen in zip(probes, pip)]} for b in BELIEFS]


def diagnose(case, probes, guess):
    """Accept a diagnosis only when the evidence rules out every other belief."""
    if isinstance(guess, list):
        guess = next(p for p in PAIRS if set(p) == set(guess)) if len(guess) == 2 else guess[0]
    alive = surviving(case, probes)
    if guess not in alive:
        for i, p in enumerate(probes):
            seen, would = run(p, belief_of(case)), run(p, guess)
            if seen != would:
                return {"verdict": "ruled_out", "probe": i, "pip": seen["output"],
                        "would": would.get("output", would.get("message"))}
    if len(alive) > 1:
        return {"verdict": "not_enough", "others": len(alive) - 1}
    return {"verdict": "proven"}


def teach(case, code, real_output, explanation):
    """Pip changes its mind only for a counterexample, its real result, and a reason."""
    c = lesson(case)
    seen = probe(case, code)
    if not seen["ok"]:
        return {"learned": False, "example": {"ok": False, "note": seen["message"]}}
    differs = norm(seen["pip"]) != norm(seen["real"])
    result = {"example": {"ok": differs, "note": "Pip's prediction and real Python disagree here." if differs
                          else "Pip already gets this one right, so it can't change Pip's mind."}}
    right = norm(real_output) == norm(seen["real"])
    result["output"] = {"ok": right, "note": "That is what Python prints." if right
                        else "That isn't what Python prints. Trace it line by line."}
    text = " ".join(explanation.lower().replace("\u2019", "'").split())
    text = text.replace("does not", "doesn't").replace("do not", "don't").replace("is not", "isn't")
    nudges = [n for pattern, n in c["concepts"] if not re.search(pattern, text)]
    if re.search(c["wrong"][0], text):
        nudges.insert(0, c["wrong"][1])
    if len(text.split()) < 5:
        nudges = ["Say a bit more. Pip needs a full sentence."]
    result["reason"] = {"ok": not nudges, "note": nudges[0] if nudges else "That addresses what Pip believed."}
    result["learned"] = differs and right and not nudges
    return result


def mark(code, answer):
    """Mark a predicted output, and say which misconception it matches, if any."""
    truth, given = real_python(code)["output"], norm(answer)
    if given == norm(truth):
        return {"correct": True, "real": truth, "matches": None}
    for b in BELIEFS:
        if given and given == norm(run(code, b).get("output", "")):
            return {"correct": False, "real": truth, "matches": b}
    return {"correct": False, "real": truth, "matches": None}


def find_mistake(code, answer):
    """Given a program and a wrong answer to it, name every belief that explains the answer."""
    if not code.strip():
        return {"ok": False, "message": "Paste the program first."}
    truth = real_python(code)
    if not truth["ok"]:
        return truth
    if not truth["output"]:
        return {"ok": False, "message": "This program prints nothing, so there's no answer to compare. Add a print()."}
    given = norm(answer)
    if not given:
        return {"ok": False, "message": "Type the answer the student gave."}
    correct = given == norm(truth["output"])
    matches = [] if correct else [b for b in BELIEFS if given == norm(run(code, b).get("output", ""))]
    return {"ok": True, "real": truth["output"], "correct": correct, "matches": matches}


def scan_class(code, answers):
    """Sort a class's answers to one question by the belief that explains them."""
    first = find_mistake(code, "?")
    if not first["ok"]:
        return first
    seen = {a: find_mistake(code, a) for a in {a for _, a in answers} if norm(a)}
    right, unknown, groups = [], [], {}
    for name, answer in answers:
        r = seen.get(answer)
        if r is None:
            continue
        who = {"name": name, "answer": answer}
        if r["correct"]:
            right.append(who)
        elif r["matches"]:
            groups.setdefault(tuple(r["matches"]), []).append(who)
        else:
            unknown.append(who)
    ordered = sorted(groups.items(), key=lambda g: -len(g[1]))
    return {"ok": True, "real": first["real"], "right": right, "unknown": unknown,
            "groups": [{"beliefs": list(b), "students": s} for b, s in ordered]}


def xray(codes):
    """Which beliefs can these questions catch, and who would slip through with the right answer?"""
    questions = []
    for code in codes:
        truth = real_python(code)
        if not truth["ok"]:
            return {**truth, "question": len(questions) + 1}
        if not truth["output"]:
            return {"ok": False, "question": len(questions) + 1, "message": "This prints nothing, so there's no answer to give. Add a print()."}
        wrong = {}
        for b in BELIEFS:
            given = run(code, b)
            if given["ok"] and norm(given["output"]) != norm(truth["output"]):
                wrong[b] = given["output"]
        questions.append({"code": code, "real": truth["output"], "wrong": wrong})
    # A belief is named only if some question gives it an answer no other belief gives.
    named = [b for b in BELIEFS if any(b in q["wrong"] and [norm(w) for w in q["wrong"].values()].count(norm(q["wrong"][b])) == 1
                                       for q in questions)]
    caught = [b for b in BELIEFS if any(b in q["wrong"] for q in questions)]
    return {"ok": True, "questions": questions, "caught": caught, "named": named,
            "missed": [b for b in BELIEFS if b not in caught]}


def walk(code, belief):
    """Pip's run and Python's run, line by line, and the first step where they part."""
    pip, real = trace(code, belief), trace(code)
    for r in (real, pip):
        if not r["ok"]:
            return r
    a, b = pip["frames"], real["frames"]
    split = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), None)
    return {"ok": True, "pip": a, "real": b, "split": split}


def mark_check(when, answers):
    return [mark(q, a) for q, a in zip(questions(when), answers)]


def call(name, args_json):
    """Single entry point for JavaScript."""
    return json.dumps({f.__name__: f for f in (
        content, belief_of, transfer, scan_class, xray, probe, suspects, board, diagnose, teach, mark, mark_check, find_mistake, walk)}[name](*json.loads(args_json)))
