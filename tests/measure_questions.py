"""How many published Python questions would notice a wrong belief?

CRUXEval (MIT License) holds 800 "what does this return?" questions written to test AI models,
not students. Download data/cruxeval.jsonl from https://github.com/facebookresearch/cruxeval, then:

    python tests/measure_questions.py cruxeval.jsonl
"""
import collections
import json
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from engine.cases import BELIEFS  # noqa: E402
from engine.game import xray  # noqa: E402
from engine.interpreter import run  # noqa: E402

lines = [json.loads(line) for line in open(sys.argv[1], encoding="utf-8") if line.strip()]
programs = [f"{q['code']}\n\nprint(f({q['input']}))" for q in lines]
results = [(code, xray([code])) for code in programs]
# Leave out the few that Pip can follow only until a belief sends the program somewhere new.
caught = [set(r["caught"]) for code, r in results if r["ok"] and all(run(code, b)["ok"] for b in BELIEFS)]
print(f"{len(caught)} of {len(lines)} questions fit the part of Python Pip knows")
print(f"{sum(not c for c in caught)} of those catch none of the {len(BELIEFS)} beliefs")
print("Questions that catch each belief:", dict(collections.Counter(b for c in caught for b in c)))
random.seed(1)
draws = [len(set().union(*random.sample(caught, 10))) for _ in range(5000)]
print(f"A random quiz of 10 catches {sum(draws) / len(draws):.1f} of {len(BELIEFS)} beliefs on average")
