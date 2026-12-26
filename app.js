// DebugPip's page. All judging happens in engine/ (Python, run by Pyodide); this file only draws.
const PYODIDE = "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/";
const FILES = ["__init__.py", "interpreter.py", "cases.py", "game.py"];
const app = document.getElementById("app");
const KEY = "debugpip-v1";

let py, data;
let saved = { pre: null, post: null, solved: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* private mode */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode */ } };

const ask = (name, ...args) => JSON.parse(py(name, JSON.stringify(args)));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const $ = (sel, root = app) => root.querySelector(sel);
const shown = (s) => (s === "" ? "(prints nothing)" : s);
const beliefText = (id) => data.beliefs.find((b) => b.id === id).text;

const FACES = {
  sure: '<path d="M38 50q7-7 14 0M68 50q7-7 14 0" /><path d="M48 66q12 11 24 0"/>',
  puzzled: '<circle cx="45" cy="50" r="3.5" fill="#1d2f57"/><circle cx="75" cy="50" r="3.5" fill="#1d2f57"/><path d="M37 39l13-4M69 33l13 5M52 69q6-6 11 0t9-2"/>',
  learned: '<circle cx="45" cy="50" r="4" fill="#1d2f57"/><circle cx="75" cy="50" r="4" fill="#1d2f57"/><path d="M47 62q13 18 26 0z" fill="#fff"/>',
};
const pip = (mood, words) => `<div class="pip"><svg viewBox="0 0 120 140" aria-hidden="true" fill="none" stroke="#1d2f57" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M27 26q2-15 18-15l37-3q13 0 13 14v62H25z" fill="#f08a9d"/><path d="M24 82h72v34q0 12-12 12H36q-12 0-12-12z" fill="#233a6b"/><path d="M24 93h72" stroke="#fff"/>
  <path d="M24 98Q8 100 9 84M96 98q15 1 15-15"/>${FACES[mood]}</svg><p class="says">${words}</p></div>`;

function draw(html) {
  app.innerHTML = html;
  app.querySelectorAll("textarea.editor").forEach(editor);
}

function editor(box) {
  let escaped = false;
  box.addEventListener("keydown", (e) => {
    const { selectionStart: s, selectionEnd: t, value: v } = box;
    const put = (text) => { e.preventDefault(); box.setRangeText(text, s, t, "end"); };
    if (e.key === "Escape") { escaped = true; return; }
    if (e.key === "Tab" && !e.shiftKey && !escaped) put("    ");
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      const line = v.slice(v.lastIndexOf("\n", s - 1) + 1, s);
      put("\n" + line.match(/^ */)[0] + (line.trimEnd().endsWith(":") ? "    " : ""));
    }
    escaped = false;
  });
}

// ---- home ------------------------------------------------------------
function home() {
  const suggested = saved.pre ? saved.pre.map((r, i) => (r.correct || saved.solved[i] ? null : i)).filter((i) => i !== null) : [];
  const count = Object.keys(saved.solved).length;
  const next = !saved.pre ? '<a class="button primary" href="#check-pre">Take the short check</a><a class="button" href="#case-0">Skip to the first case</a>'
    : count < data.cases.length ? `<a class="button primary" href="#case-${suggested[0] ?? data.cases.findIndex((_, i) => !saved.solved[i])}">Open the next case</a>${count && !saved.post ? '<a class="button" href="#check-post">Take the after check</a>' : ""}`
      : saved.post ? '<a class="button primary" href="#results">See your results</a>' : '<a class="button primary" href="#check-post">Take the after check</a>';
  draw(`<section class="hero"><div class="stack">
      <h1>Pip is wrong about Python. Find out why.</h1>
      <p class="lead">Pip has one mistaken belief and follows it perfectly. Write small programs to expose it, prove what it is, then teach Pip better.</p>
      <div class="row">${next}</div></div>
    <div>${pip("sure", "Easy. I know this one.")}
      <div class="notebook"><pre>nums = [3, 1, 2]
nums = nums.sort()
print(nums)</pre><p class="soft">Pip predicts</p><pre class="hand">[1, 2, 3]</pre><div class="entry" id="demo"><button class="quiet">Check with real Python</button></div></div></div></section>
    <section><h2>Six cases</h2>
      ${suggested.length ? `<p class="soft">Your check suggests starting with ${esc(data.cases[suggested[0]].title)}.</p>` : ""}
      <ol class="cases">${data.cases.map((c, i) => `<li><a href="#case-${i}"><strong>${esc(c.title)}</strong><span>${esc(c.intro)}</span><span class="${saved.solved[i] ? "done" : "soft"}">${saved.solved[i] ? "Solved" : "Open"}</span></a></li>`).join("")}</ol></section>`);
  $("#demo button").onclick = () => {
    const r = ask("mark", "nums = [3, 1, 2]\nnums = nums.sort()\nprint(nums)", "[1, 2, 3]");
    $("#demo").innerHTML = `<p class="real">Python prints <strong>${esc(r.real)}</strong></p><p>Pip believes: ${esc(beliefText(r.matches).toLowerCase())}.</p>`;
    $(".pip").outerHTML = pip("puzzled", "Wait. Where did my list go?");
  };
}

// ---- before / after check -------------------------------------------
function check(when) {
  const items = data.check[when];
  draw(`<form class="stack"><h1>${when === "pre" ? "Before you start" : "After the cases"}</h1>
    <p class="lead">Type exactly what each program prints. Don't run them anywhere; a wrong answer is useful here.</p>
    <div class="questions">${items.map((q, i) => `<div><pre class="code">${esc(q)}</pre><label for="q${i}" style="margin-top:12px">This prints</label><textarea id="q${i}" rows="3" spellcheck="false" autocapitalize="off"></textarea></div>`).join("")}</div>
    <p class="no" role="alert"></p><button class="primary">Finish check</button></form>`);
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const answers = items.map((_, i) => $(`#q${i}`).value);
    const empty = answers.findIndex((a) => !a.trim());
    if (empty >= 0) { $("[role=alert]").textContent = `Question ${empty + 1} is empty. Take your best guess.`; $(`#q${empty}`).focus(); return; }
    saved[when] = ask("mark_check", when, answers);
    save();
    location.hash = when === "pre" ? "#ready" : "#results";
  };
}

function ready() {
  if (!saved.pre) { location.hash = "#check-pre"; return; }
  const right = saved.pre.filter((r) => r.correct).length;
  const shared = saved.pre.filter((r) => r.matches).length;
  const first = Math.max(0, saved.pre.findIndex((r) => !r.correct));
  draw(`<section class="stack">${pip(shared ? "sure" : "puzzled", shared ? "Hey, we think alike!" : "You're tough. Teach me?")}
    <h1>${right} of 6 right</h1>
    <p class="lead">${shared ? `${shared} of your answers ${shared === 1 ? "is" : "are"} exactly what Pip would say, so you may share ${shared === 1 ? "a belief" : "some beliefs"}. The cases will show you which.` : "None of your answers match Pip's mistakes. The cases will test whether you can explain why."}</p>
    <a class="button primary" href="#case-${first}">Open ${esc(data.cases[first].title)}</a></section>`);
}

// ---- a case ----------------------------------------------------------
function playCase(n) {
  const c = data.cases[n];
  if (!c) { location.hash = "#home"; return; }
  const s = { step: 0, probes: [], out: new Set(), hints: 0, guess: null, tries: 0, proofs: [] };
  const STEPS = ["Probe", "Diagnose", "Teach", "Prove"];

  draw(`<h1>${esc(c.title)}</h1><p class="lead" style="margin-top:12px">${esc(c.intro)}</p>
    <div class="bench"><div><ol class="steps" aria-label="Steps"></ol><div id="work" style="margin-top:24px"></div></div>
    <div class="side"><div id="pip" aria-live="polite"></div><div class="notebook" id="book"></div></div><div id="diag"></div></div>`);

  const mood = (m, words) => {
    const el = $("#pip");
    el.innerHTML = pip(m, words);
    el.classList.remove("wobble"); void el.offsetWidth; el.classList.add("wobble");
  };
  const steps = () => {
    $(".steps").innerHTML = STEPS.map((t, i) => `<li ${i === s.step ? 'aria-current="step"' : ""}>${t}</li>`).join("");
  };
  const book = () => {
    $("#book").innerHTML = s.probes.length ? s.probes.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => `<div class="entry"><h3>Program ${i + 1}</h3><pre>${esc(p.code)}</pre>
      <p class="soft">Pip predicts</p><pre class="hand">${esc(shown(p.pip))}</pre>
      ${p.checked ? `<p class="soft">Python prints</p><pre class="hand real ${p.pip === p.real ? "agrees" : ""}">${esc(shown(p.real))}</pre>` : `<button class="quiet" data-check="${i}">Check with real Python</button>`}</div>`).join("")
      : "<p>Pip's predictions will be written here.</p>";
    app.querySelectorAll("[data-check]").forEach((b) => {
      b.onclick = () => {
        const p = s.probes[b.dataset.check];
        p.checked = true;
        book();
        if (p.pip !== p.real) mood("puzzled", s.step === 0 ? "Huh? But I followed the rules." : "That's not what I expected.");
      };
    });
  };

  const probing = () => {
    s.step = 0; steps();
    $("#work").innerHTML = `<div class="stack"><label for="code">Write a program for Pip</label>
      <textarea id="code" class="editor" rows="9" spellcheck="false" autocapitalize="off" style="margin-top:6px">${esc(s.draft ?? c.starter)}</textarea>
      <p class="no" id="err" role="alert"></p>
      <div class="row"><button class="primary" id="run">Ask Pip</button><button class="quiet" id="hint">${s.hints < c.hints.length ? "Show a hint" : "No more hints"}</button></div>
      <ul id="hints" style="padding-left:20px"></ul></div>`;
    editor($("#code"));
    const hints = () => { $("#hints").innerHTML = c.hints.slice(0, s.hints).map((h) => `<li>${esc(h)}</li>`).join(""); $("#hint").disabled = s.hints >= c.hints.length; if (s.hints >= c.hints.length) $("#hint").textContent = "No more hints"; };
    hints();
    $("#hint").onclick = () => { s.hints++; hints(); };
    const go = () => {
      const code = $("#code").value;
      s.draft = code;
      const r = ask("probe", n, code);
      $("#err").textContent = r.ok ? "" : r.message;
      if (!r.ok) return;
      if (s.probes.some((p) => p.code === code)) { $("#err").textContent = "Pip has already answered that one. Change something."; return; }
      s.probes.push({ code, ...r, checked: false });
      book(); diagnose();
      mood("sure", ["Easy.", "Got it.", "Definitely this.", "I'm sure."][s.probes.length % 4]);
    };
    $("#run").onclick = go;
    $("#code").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
    diagnose();
  };

  const diagnose = (note = "") => {
    if (!s.probes.length) { $("#diag").innerHTML = '<p class="soft">Ask Pip about at least one program, then say what Pip believes.</p>'; return; }
    s.step = Math.max(s.step, 1); steps();
    $("#diag").innerHTML = `<form class="stack"><h2>What does Pip believe?</h2><fieldset><legend>Your evidence has to rule out every other belief.</legend>
      ${data.beliefs.map((b) => `<label class="belief ${s.out.has(b.id) ? "out" : ""}"><input type="radio" name="b" value="${b.id}" ${s.guess === b.id ? "checked" : ""} ${s.out.has(b.id) ? "disabled" : ""}><span>${esc(b.text)}</span></label>`).join("")}</fieldset>
      <div role="status">${note}</div><button class="primary">Accuse</button></form>`;
    app.querySelectorAll("[name=b]").forEach((r) => { r.onchange = () => { s.guess = r.value; }; });
    $("#diag form").onsubmit = (e) => {
      e.preventDefault();
      if (!s.guess) { diagnose('<p class="note bad">Choose a belief first.</p>'); return; }
      const r = ask("diagnose", n, s.probes.map((p) => p.code), s.guess);
      s.tries++;
      if (r.verdict === "ruled_out") {
        s.out.add(s.guess); s.guess = null;
        diagnose(`<div class="note bad"><p>Program ${r.probe + 1} rules that out. Someone who believed it would predict:</p><pre>${esc(shown(r.would))}</pre><p>Pip predicted:</p><pre>${esc(shown(r.pip))}</pre></div>`);
      } else if (r.verdict === "not_enough") {
        diagnose(`<p class="note">That fits so far, but so ${r.others === 1 ? "does 1 other belief" : `do ${r.others} other beliefs`}. Write a program where it would make Pip slip up.</p>`);
      } else { mood("puzzled", "I do think that. Isn't it true?"); teaching(); }
    };
  };

  const teaching = () => {
    s.step = 2; steps();
    $("#diag").innerHTML = "";
    const last = s.probes[s.probes.length - 1].code;
    $("#work").innerHTML = `<form class="stack"><p class="note good">Proven. Pip believes: <strong>${esc(beliefText(s.guess))}</strong>.</p>
      <h2>Change Pip's mind</h2>
      <div><label for="tc">A program Pip gets wrong</label><textarea id="tc" class="editor" rows="7" spellcheck="false" autocapitalize="off">${esc(last)}</textarea><p class="field-note" id="n-example"></p></div>
      <div><label for="to">What Python really prints</label><textarea id="to" rows="3" spellcheck="false" autocapitalize="off"></textarea><p class="field-note" id="n-output"></p></div>
      <div><label for="tr">Why, in your own words</label><textarea id="tr" class="prose" rows="4" placeholder="Explain the real rule to Pip"></textarea><p class="field-note" id="n-reason"></p></div>
      <button class="primary">Teach Pip</button></form>`;
    editor($("#tc"));
    $("#tc").focus({ preventScroll: true });
    $(".bench").scrollIntoView({ block: "start" });
    let failed = 0;
    $("#work form").onsubmit = (e) => {
      e.preventDefault();
      const r = ask("teach", n, $("#tc").value, $("#to").value, $("#tr").value);
      for (const k of ["example", "output", "reason"]) {
        const el = $(`#n-${k}`);
        el.textContent = r[k]?.note ?? "";
        el.className = `field-note ${r[k]?.ok ? "ok" : "no"}`;
      }
      if (r.learned) { s.reason = $("#tr").value; proving(); return; }
      failed++;
      mood("puzzled", failed > 1 ? "I'm close, but not there yet." : "I don't quite follow.");
    };
  };

  const proving = () => {
    s.step = 3; steps();
    const i = s.proofs.length;
    if (i === c.transfer.length) { finish(); return; }
    if (i === 0) mood("learned", "Oh! That changes everything. Test me.");
    $("#work").innerHTML = `<form class="stack"><h2>${i === 0 ? "Pip gets it. Do you?" : "One more"}</h2><p>Predict this new program before Pip answers.</p>
      <pre class="code">${esc(c.transfer[i])}</pre><label for="pa">This prints</label><textarea id="pa" rows="3" spellcheck="false" autocapitalize="off"></textarea>
      <div role="status"></div><button class="primary">Compare with Pip</button></form>`;
    $("#pa").focus({ preventScroll: true });
    $("#work form").onsubmit = (e) => {
      e.preventDefault();
      if (!$("#pa").value.trim()) { $("#work [role=status]").innerHTML = '<p class="note bad">Write your prediction first.</p>'; return; }
      const r = ask("mark", c.transfer[i], $("#pa").value);
      s.proofs.push(r.correct);
      $("#work [role=status]").innerHTML = `<div class="note ${r.correct ? "good" : "bad"}"><p>${r.correct ? "You and Pip agree, and Python does too:" : `Not this time.${r.matches ? ` Your answer fits the belief "${esc(beliefText(r.matches))}".` : ""} Pip and Python both say:`}</p><pre>${esc(shown(r.real))}</pre></div>`;
      $("#pa").readOnly = true;
      const b = $("#work form button");
      b.textContent = i + 1 < c.transfer.length ? "Next program" : "Close the case";
      $("#work form").onsubmit = (ev) => { ev.preventDefault(); proving(); };
      b.focus();
    };
  };

  const finish = () => {
    saved.solved[n] = { programs: s.probes.length, accusations: s.tries, hints: s.hints, transfer: s.proofs.filter(Boolean).length };
    save();
    mood("learned", "Thanks. I won't forget that.");
    const next = data.cases.findIndex((_, i) => !saved.solved[i]);
    $("#work").innerHTML = `<div class="stack"><h2>Case closed</h2>
      <p>You needed ${s.probes.length} program${s.probes.length === 1 ? "" : "s"} and ${s.tries} accusation${s.tries === 1 ? "" : "s"}, and predicted ${s.proofs.filter(Boolean).length} of ${s.proofs.length} new programs.</p>
      <p>What you taught Pip:</p><p class="note good">${esc(s.reason)}</p>
      <div class="row">${next >= 0 ? `<a class="button primary" href="#case-${next}">Open ${esc(data.cases[next].title)}</a>` : `<a class="button primary" href="${saved.pre ? "#check-post" : "#results"}">${saved.pre ? "Take the after check" : "See your results"}</a>`}<a class="button" href="#home">All cases</a></div></div>`;
  };

  mood("sure", "Ask me anything. I'm good at this.");
  book(); probing();
}

// ---- results ---------------------------------------------------------
function results() {
  const { pre, post, solved } = saved;
  const n = (r) => r.filter((x) => x.correct).length;
  const cell = (r) => (!r ? "Not taken" : r.correct ? '<span class="ok">Right</span>' : `<span class="no">${r.matches ? "Same mistake as Pip" : "Wrong"}</span>`);
  if (!pre && !post && !Object.keys(solved).length) {
    draw('<section class="stack"><h1>No results yet</h1><p class="lead">Take the check before you play and again afterwards to see what changed.</p><a class="button primary" href="#check-pre">Take the short check</a></section>');
    return;
  }
  draw(`<section class="stack"><h1>${pre && post ? `${n(pre)} of 6 before, ${n(post)} of 6 after` : "Your results so far"}</h1>
    ${pre && post ? "" : `<p class="lead">${pre ? "Take the after check when you've solved some cases." : "You skipped the first check, so there's nothing to compare with."}</p>`}
    <div class="scroll"><table><thead><tr><th scope="col">Case</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Programs used</th><th scope="col">New programs predicted</th></tr></thead>
    <tbody>${data.cases.map((c, i) => `<tr><th scope="row">${esc(c.title)}</th><td>${cell(pre?.[i])}</td><td>${cell(post?.[i])}</td><td>${solved[i]?.programs ?? "Not solved"}</td><td>${solved[i] ? `${solved[i].transfer} of 2` : "Not solved"}</td></tr>`).join("")}</tbody></table></div>
    <div class="row">${pre && !post ? '<a class="button primary" href="#check-post">Take the after check</a>' : ""}<button id="csv">Download as CSV</button><button class="quiet" id="reset">Clear my results</button></div>
    <p class="soft">Results stay in this browser. Nothing is sent anywhere.</p></section>`);
  $("#csv").onclick = () => {
    const mark = (r) => (!r ? "" : r.correct ? "right" : r.matches ? `misconception:${r.matches}` : "wrong");
    const rows = [["case", "before", "after", "programs", "accusations", "hints", "transfer_correct"],
      ...data.cases.map((c, i) => [c.title, mark(pre?.[i]), mark(post?.[i]), solved[i]?.programs ?? "", solved[i]?.accusations ?? "", solved[i]?.hints ?? "", solved[i]?.transfer ?? ""])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    a.download = "debugpip-results.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  let sure = false;
  $("#reset").onclick = (e) => {
    if (!sure) { sure = true; e.target.textContent = "Clear everything? Press again"; return; }
    saved = { pre: null, post: null, solved: {} }; save(); results();
  };
}

// ---- routing and start ----------------------------------------------
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith("case-")) playCase(Number(h.slice(5)));
  else ({ "check-pre": () => check("pre"), "check-post": () => check("post"), ready, results }[h] || home)();
  window.scrollTo(0, 0);
}

try {
  const { loadPyodide } = await import(PYODIDE + "pyodide.mjs");
  const [runtime, ...sources] = await Promise.all([loadPyodide({ indexURL: PYODIDE }),
    ...FILES.map((f) => fetch(`engine/${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.text(); }))]);
  runtime.FS.mkdir("engine");
  FILES.forEach((f, i) => runtime.FS.writeFile(`engine/${f}`, sources[i]));
  py = runtime.runPython("import sys; sys.path.insert(0, '.')\nfrom engine.game import call\ncall");
  data = ask("content");
  window.addEventListener("hashchange", () => { route(); app.focus({ preventScroll: true }); });
  route();
} catch (err) {
  console.error(err);
  app.innerHTML = `<div class="loading"><p>Pip couldn't start. ${location.protocol === "file:" ? "Open this folder through a local web server: run <strong>python -m http.server</strong> here, then visit localhost:8000." : "Check your internet connection, then reload the page."}</p></div>`;
}
