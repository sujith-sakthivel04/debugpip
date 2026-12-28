# DebugPip

**Pip is wrong about Python. Find out why.**

[Play it](https://sujith-sakthivel04.github.io/debugpip/) | [Watch the demo video](https://youtu.be/khHIQO90k18)

Pip is a simulated student with one mistaken belief, such as "`b = a` makes a copy of the list". You write small programs to expose the belief, prove which one it is, and teach Pip the real rule. There is no answer to copy: you have to understand the mistake.

## How a case works

1. **Probe.** Write a program. Pip predicts its output, and you can check against real Python.
2. **Diagnose.** Accuse Pip of one of ten beliefs. The accusation holds only when your programs rule out the other nine. A counter shows how many still fit.
3. **Teach.** Give a program Pip gets wrong, its real output, and the reason. If you're stuck, step inside Pip's head: Pip's memory and Python's run side by side, line by line, up to the point where they part.
4. **Prove.** Predict two new programs yourself before Pip answers.

There are ten cases, one for each belief. A short check before and after them shows what changed, and a later check, a week or more on, uses ten new questions to see whether it lasted. When your wrong answer is exactly what one of the beliefs would produce, the results say so. You can also mark an answer "I'm sure", because being sure and wrong points to a misconception, not a slip.

Short on time? Open `#tour` and a case plays itself in about a minute.

## Also in the app

- **Pull Pip:** Pip hangs on elastic at the top right. Pull, and a map rolls down with every feature on it.
- **Two heads:** drop any of the ten beliefs into Pip's head, write any program, and run it in Pip's head and in real Python side by side.
- **Real Python** is a snake that leans in with its answer when you check one of Pip's.
- **Mystery Pip:** a hidden belief, six programs, no hints. The daily mystery is the same for everyone, and each has a four-digit number. Dial a friend's number on the lock to get the same Pip. A line-up shows which of the ten beliefs you've caught so far.
- **Double trouble:** two wrong beliefs at once. That's 55 combinations and nine programs.
- **Experiment review:** how many ideas each of your programs ruled out, and which one did the most work.
- **Notebook:** a pad with four pages: stickers for closed cases, the rules you taught Pip, your before, after and later results drawn as heads with the wrong ideas still inside, and a written report with a CSV download. It can also save a calendar reminder for the later check.
- **Rubbing out:** Pip is an eraser. On the front page, grab one of ten wrong ideas and scrub it on Pip to see what is really true. In a case, rub the old belief off to uncover the real rule. A button does the same if you can't drag.
- **Pip's street:** scroll to walk past all ten cases, from morning to night, or jump to one by number.
- The window in Pip's head shows one ball for every belief that still fits your evidence.
- Optional sound, and a layout for phones. Animation is off if your device asks for reduced motion.

## For teachers

- **Find a mistake:** paste a program and a student's wrong answer to see which belief explains it, with a line-by-line walk to where it goes wrong.
- **X-ray a question:** paste a quiz question to see which wrong beliefs would still get it right. Add a question for each gap, then print it as a quiz or copy it as multiple choice. A ready-made ten-question quiz (Print a quiz) catches all ten beliefs. Every wrong option is what a real belief would print, and the answer key says which.
- **Scan a class:** paste everyone's answers to one question. Students are grouped by the belief that explains their answer, with the rule to teach and a question to ask next.
- **Make a case:** choose a belief, write a story and send the link. The whole case is inside the link.

All of it runs in the browser. Names and answers aren't sent or saved.

## Run it

No build step, account or API key.

```
python -m http.server
```

Open http://localhost:8000. The front page opens at once. The first visit needs internet, because the cases download Python for the browser (Pyodide). After that it works offline.

To publish: push to GitHub, then Settings > Pages > Deploy from a branch > `main` / root.

## How it works

`engine/interpreter.py` is a small Python interpreter built on the standard `ast` module. Each belief changes one rule in it:

```python
if "copy_assign" in self.beliefs and isinstance(node.value, ast.Name) \
        and isinstance(value, (list, dict, set)):
    value = value.copy()  # Wrong rule: b = a makes a second list.
```

So Pip is wrong consistently, and predictions, diagnoses and marking are all computed. No language model is used.

| File | Purpose |
|---|---|
| `engine/interpreter.py` | The interpreter and its swappable wrong rules |
| `engine/cases.py` | Beliefs, cases, hints, check questions |
| `engine/game.py` | Probing, diagnosing, teaching, marking, mysteries, question X-ray, class scan |
| `app.js`, `style.css` | The page |
| `desk.js` | The teacher tools |
| `tour.js` | The case that plays itself |
| `sw.js` | Offline use |
| `index.html` | Loads everything. Raise the `?v=` number on every file here when you change the site, so nobody gets a mix of old and new |
| `toy.js` | The front page: ideas to throw and rub out |
| `street.js` | The street of cases |
| `hang.js` | The pencil-case header with its zip, and the map Pip pulls down |
| `rooms.js`, `rooms.css`, `props.js` | The desk, line-up, lock, two heads, notebook and floor, with their styles and drawings |
| `school.css` | The header, the map, and the school surface under each page |
| `front.js` | Front page data, made by `tests/make_front.py`, so the page opens before Python has downloaded |
| `art.js` | Drawings and sound |
| `stage.js` | Rubbing out, the window in Pip's head, stamps, the torch, page wipes |
| `tests/` | Engine tests |

## Tests

```
pip install pytest
python -m pytest
```

If you change `engine/cases.py`, run `python tests/make_front.py` too. A test fails if you forget.

- 142 programs give the same output in the interpreter (with no belief) and in real Python.
- 60 probe programs, six per belief, each expose their own belief, and none of the other nine gives the same answer. The mistake finder names the right belief for all 60.
- All 45 pairs of beliefs run together, for Double trouble.
- The before, after and later checks each catch all ten beliefs, and no later question appears earlier in the app.
- The line-by-line walk ends with the same output as an ordinary run.
- 117 sample explanations check the teaching step: 1 of 81 correct ones is turned away and 1 of 36 wrong ones gets through. They are made-up samples, not collected from learners, and some shaped the patterns, so real learners will see more misses.

## How often do ordinary questions notice?

[CRUXEval](https://github.com/facebookresearch/cruxeval) is a public set of 800 "what does this return?" Python questions, written to test AI models. Pip can read 533 of them.

- 379 of the 533 (71%) catch none of the ten beliefs. Someone holding any one of them would still answer correctly.
- All 533 together catch only five of the ten.
- A random quiz of ten catches 1.8 beliefs on average.

These aren't classroom questions, so this shows how easily a question misses a belief, not how good school quizzes are. To repeat it, run `tests/measure_questions.py`.

## Limits

- The X-ray and class scan know ten beliefs. "Catches all 10" doesn't mean a question catches every misunderstanding.
- An answer that fits a belief is a strong hint about what a student thinks, not proof.
- Pip reads a subset of Python: no imports, classes, `input()` or exceptions.
- Explanations are checked with word patterns, so a correct explanation in unusual words can be turned away, and a careless one can pass. That's why teaching also needs a working counterexample and its real output.

## Built on

- Brown and Burton (1978), *Diagnostic models for procedural bugs in basic mathematical skills*: modelling mistakes as small edits to a correct procedure.
- Chase, Chin, Oppezzo and Schwartz (2009), [*Teachable Agents and the Protégé Effect*](https://doi.org/10.1007/s10956-009-9180-4): students put in more effort when learning for an agent they teach.
- Hasan, Bagayoko and Kelley (1999), [*Misconceptions and the Certainty of Response Index (CRI)*](https://iopscience.iop.org/article/10.1088/0031-9120/34/5/304): a wrong answer given with confidence points to a misconception.
- Qian and Lehman (2017), [*Students' Misconceptions and Other Difficulties in Introductory Programming*](https://doi.org/10.1145/3077618).

Uses [Pyodide](https://pyodide.org) (MPL 2.0) and the fonts Bagel Fat One, Schibsted Grotesk, JetBrains Mono and Patrick Hand (SIL Open Font License). Code is under the MIT License.
