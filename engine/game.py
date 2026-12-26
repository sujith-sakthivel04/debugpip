"""The rules of play. Every function takes and returns plain JSON-friendly data."""
import contextlib
import io
import json
import re

from .cases import BELIEFS, CASES
from .interpreter import run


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


def content():
    """Everything the page needs to draw itself. Beliefs behind cases are not included."""
    return {
        "beliefs": [{"id": k, "text": v} for k, v in BELIEFS.items()],
        "cases": [{k: c[k] for k in ("title", "intro", "starter", "hints", "transfer")} for c in CASES],
        "check": {when: [c[when] for c in CASES] for when in ("pre", "post")},
    }


def probe(case, code, taught=False):
    if not code.strip():
        return {"ok": False, "message": "Write a small program first."}
    truth = real_python(code)
    pip = truth if taught else run(code, CASES[case]["belief"])
    if not truth["ok"]:
        return truth
    if not pip["ok"]:
        return pip
    if not truth["output"] and not pip["output"]:
        return {"ok": False, "message": "Nothing is printed, so Pip has nothing to predict. Add a print()."}
    return {"ok": True, "pip": pip["output"], "real": truth["output"]}


def surviving(case, probes):
    """Beliefs that would have produced every prediction Pip has made so far."""
    pip = [run(p, CASES[case]["belief"]) for p in probes]
    return [b for b in BELIEFS if all(run(p, b) == seen for p, seen in zip(probes, pip))]


def diagnose(case, probes, guess):
    """Accept a diagnosis only when the evidence rules out every other belief."""
    alive = surviving(case, probes)
    if guess not in alive:
        for i, p in enumerate(probes):
            seen, would = run(p, CASES[case]["belief"]), run(p, guess)
            if seen != would:
                return {"verdict": "ruled_out", "probe": i, "pip": seen["output"],
                        "would": would.get("output", would.get("message"))}
    if len(alive) > 1:
        return {"verdict": "not_enough", "others": len(alive) - 1}
    return {"verdict": "proven"}


def teach(case, code, real_output, explanation):
    """Pip changes its mind only for a counterexample, its real result, and a reason."""
    c = CASES[case]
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


def mark_check(when, answers):
    return [mark(c[when], a) for c, a in zip(CASES, answers)]


def call(name, args_json):
    """Single entry point for JavaScript."""
    return json.dumps({f.__name__: f for f in (content, probe, diagnose, teach, mark, mark_check)}[name](*json.loads(args_json)))
