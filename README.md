# DebugPip

**Pip is wrong about Python. Find out why.**

Pip is a simulated student with one mistaken belief, such as "`b = a` makes a copy of the list". You write small programs to expose the belief, prove which one it is, and teach Pip the real rule. There is no answer to copy: you have to understand the mistake.

## How a case works

1. **Probe.** Write a program. Pip predicts its output, and you can check against real Python.
2. **Diagnose.** Accuse Pip of one of eight beliefs. The accusation holds only when your programs rule out the other seven.
3. **Teach.** Give a program Pip gets wrong, its real output, and the reason.
4. **Prove.** Predict two new programs yourself before Pip answers.

A short check before and after the cases shows what changed. When your wrong answer is exactly what one of the beliefs would produce, the results say so.

## Run it

No build step, account or API key.

```
python -m http.server
```

Open http://localhost:8000. The first visit needs internet, because it downloads Python for the browser (Pyodide).

To publish: push to GitHub, then Settings > Pages > Deploy from a branch > `main` / root.

## How it works

`engine/interpreter.py` is a small Python interpreter built on the standard `ast` module. Each belief changes one rule in it:

```python
if self.belief == "copy_assign" and isinstance(node.value, ast.Name) \
        and isinstance(value, (list, dict, set)):
    value = value.copy()  # Wrong rule: b = a makes a second list.
```

So Pip is wrong consistently, and predictions, diagnoses and marking are all computed. No language model is used.

| File | Purpose |
|---|---|
| `engine/interpreter.py` | The interpreter and its swappable wrong rules |
| `engine/cases.py` | Beliefs, cases, hints, check questions |
| `engine/game.py` | Probing, diagnosing, teaching, marking |
| `app.js`, `style.css`, `index.html` | The page |
| `tests/` | Engine tests |

## Tests

```
pip install pytest
python -m pytest
```

- 120 programs give the same output in the interpreter (with no belief) and in real Python.
- 48 probe programs, six per belief, each expose their own belief, and none of the other seven gives the same answer.

## Limits

- Pip reads a subset of Python: no imports, classes, `input()` or exceptions.
- Explanations are checked with word patterns, so a correct explanation in unusual words can be turned away, and a careless one can pass. That's why teaching also needs a working counterexample and its real output.

## Built on

- Brown and Burton (1978), *Diagnostic models for procedural bugs in basic mathematical skills*: modelling mistakes as small edits to a correct procedure.
- Chase, Chin, Oppezzo and Schwartz (2009), [*Teachable Agents and the Protégé Effect*](https://doi.org/10.1007/s10956-009-9180-4): students put in more effort when learning for an agent they teach.
- Qian and Lehman (2017), [*Students' Misconceptions and Other Difficulties in Introductory Programming*](https://doi.org/10.1145/3077618).

Uses [Pyodide](https://pyodide.org) (MPL 2.0) and the fonts Schibsted Grotesk, JetBrains Mono and Patrick Hand (SIL Open Font License). Developed with help from Claude, an AI assistant. Code is under the MIT License.
