// DebugPip's page. All judging happens in engine/ (Python, run by Pyodide); this file only draws.
import { bigPip, body, pip, play, setMood, sleeper, snake, stars, sticker, attic, watchPointer } from "./art.js";
import { burst, feed, lean, mind, rubOut, scrolled, shine, slab, stamp, wipe } from "./stage.js";
import { FRONT } from "./front.js";
import { place, street, streetHtml } from "./street.js";
import { toy, toyHtml } from "./toy.js";
import { COLORS, copy, makeDesk, unpack } from "./desk.js";
import { hang } from "./hang.js";
import { DOODLES } from "./props.js";
import { makeRooms, rail, toolTop } from "./rooms.js";
import { tour } from "./tour.js";

const PYODIDE = "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/";
const FILES = ["__init__.py", "interpreter.py", "cases.py", "game.py"];
const MYSTERY_PROGRAMS = 6, DOUBLE_PROGRAMS = 9;
const app = document.getElementById("app");

let py, failed = false, desk, rooms, line;
const data = FRONT.content;
const load = (key, start) => { try { return { ...start, ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch { return start; } };
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };
const blank = () => ({ pre: null, post: null, later: null, postAt: null, solved: {}, mystery: {} });
let saved = load("debugpip-v1", blank());
// Anything damaged in the browser's storage is treated as not taken yet, so no page can break on it.
for (const k of ["pre", "post", "later"]) if (!Array.isArray(saved[k]) || saved[k].length !== data.cases.length) saved[k] = null;
for (const k of ["solved", "mystery"]) if (!saved[k] || typeof saved[k] !== "object" || Array.isArray(saved[k])) saved[k] = {};
const prefs = load("debugpip-prefs", {});
const save = () => store("debugpip-v1", saved);
const sound = (name) => play(name, prefs.sound);

const ask = (name, ...args) => JSON.parse(py(name, JSON.stringify(args)));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const $ = (sel, root = app) => root.querySelector(sel);
const shown = (s) => (s === "" ? "(prints nothing)" : s);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const belief = (id) => data.beliefs.find((b) => b.id === id);
const beliefText = (id) => belief(id).text;
const colorOf = (id) => COLORS[data.beliefs.findIndex((b) => b.id === id)];
const right = (r) => r.filter((x) => x.correct).length;
const starsFor = (r) => 1 + (r.hints === 0) + (r.transfer === 2);

function draw(html) {
  app.innerHTML = html;
  app.querySelectorAll("textarea.editor").forEach(editor);
}
const SWASH = '<svg class="swash" viewBox="0 0 520 22" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M6 14Q130 2 262 9T512 6Q380 12 300 18"/></svg>';
const band = (title, lead, extra = "") => `<div class="page intro"><h1>${title}</h1>${SWASH}<p class="lead">${lead}</p>${extra}</div>`;
// The page's colour says where you are: blue to investigate, night inside Pip's head, lime once it's solved.
const world = (name) => { document.documentElement.dataset.world = name; };

// ---- writing code ----------------------------------------------------
const SNIPPETS = [["list", "items = [1, 2, 3]"], ["text", 'word = "hello"'], ["for loop", "for x in items:\n    print(x)"], ["if / else", 'if x == 1:\n    print("yes")\nelse:\n    print("no")'], ["function", "def f(x):\n    return x\n\nprint(f(1))"], ["print", "print()"]];
const snippets = `<div class="chips" role="group" aria-label="Insert code">${SNIPPETS.map(([name], i) => `<button type="button" data-snippet="${i}">${name}</button>`).join("")}</div>`;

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

function wireSnippets(root, box) {
  let clicked = false;
  box.addEventListener("focus", () => { clicked = true; });
  root.querySelectorAll("[data-snippet]").forEach((b) => {
    b.onclick = () => {
      if (!clicked) box.setSelectionRange(box.value.length, box.value.length); // Nobody has chosen a place yet, so add it at the end.
      clicked = true;
      const at = box.selectionEnd, before = box.value.slice(0, at), after = box.value.slice(at);
      box.setRangeText((before && !before.endsWith("\n") ? "\n" : "") + SNIPPETS[b.dataset.snippet][1] + (after && !after.startsWith("\n") ? "\n" : ""), at, at, "end");
      box.focus();
    };
  });
}

// ---- rubbing out a belief --------------------------------------------
const rub = (id, k = 0) => `<div class="rub" id="rub-${k}"><div class="truth"><p class="hand">${esc(belief(id).rule)}</p><pre class="fix">${esc(belief(id).fix)}</pre></div></div>
  <button type="button" class="quiet rub-help" id="rub-${k}-auto">Rub it out for me</button>`;
function wireRub(id, k = 0) {
  const root = $(`#rub-${k}`), help = $(`#rub-${k}-auto`);
  const { auto } = rubOut(root, slab(beliefText(id), { size: .3, lines: true }), { sound: () => prefs.sound, done: () => { help.remove(); sound("proven"); } });
  help.onclick = auto;
}

// ---- step inside Pip's head ------------------------------------------
// One picture of memory: a box for each list, with every name for it stuck on top.
function memory(f, o) {
  const same = (g, v) => o.scopes.find((x) => x.where === g.where)?.vars.some((w) => w.name === v.name && w.value === v.value && w.box === v.box);
  const boxes = new Map(), plain = [];
  for (const g of f.scopes) for (const v of g.vars) {
    const tag = { name: g.where ? `${v.name} in ${g.where}()` : v.name, value: v.value, off: !same(g, v) };
    if (v.box) boxes.set(v.box, [...(boxes.get(v.box) || []), tag]); else plain.push(tag);
  }
  const name = (t) => `<b class="${t.off ? "differs" : ""}">${esc(t.name)}</b>`;
  return `<div class="memory">${[...boxes].map(([, tags]) => `<div class="box"><span>${tags.map(name).join("")}</span><code>${esc(tags[0].value)}</code></div>`).join("")}${plain.map((t) => `<div class="value"><span>${name(t)}</span><code>${esc(t.value)}</code></div>`).join("") || (boxes.size ? "" : "<p>Nothing remembered yet.</p>")}</div>
    <p class="printed ${f.out === o.out ? "" : "differs"}">${f.out ? `Printed <code>${esc(f.out)}</code>` : "Nothing printed yet."}</p>`;
}

function walker(root, code, id, fromSplit = false) {
  const r = ask("walk", code, id);
  if (!r.ok) { root.innerHTML = `<p class="note bad">${esc(r.message)}</p>`; return; }
  const last = Math.max(r.pip.length, r.real.length) - 1;
  const at = (frames, i) => frames[Math.min(i, frames.length - 1)];
  let i = 0;
  const splitLine = r.split ? at(r.pip, r.split - 1).line : 0;
  const story = () => {
    const p = at(r.pip, i), q = at(r.real, i);
    if (r.split !== null && i === r.split) return p.line !== q.line ? `After line ${splitLine}, Pip and Python go different ways.` : `Line ${splitLine} did something different in Pip's head.`;
    if (i >= last) return "Both have finished.";
    if (p.line === q.line) return `Line ${p.line} runs next.`;
    const next = (f) => (f.line ? `is about to run line ${f.line}` : "has finished");
    return `Pip ${next(p)}. Python ${next(q)}.`;
  };
  root.innerHTML = `<div class="walk"><div class="walk-code"></div><div class="walk-controls"><button type="button" data-go="-1">Back</button><button type="button" data-go="1" class="primary">Next step</button>
      ${r.split === null ? "" : '<button type="button" class="quiet" data-split>Jump to where they part</button>'}
      <input type="range" min="0" max="${last}" value="0" aria-label="Step"></div>
    <p class="walk-story" role="status"></p><div class="walk-minds"><section><h3>In Pip's head</h3><div data-mind="pip"></div></section><section><h3>In real Python</h3><div data-mind="real"></div></section></div>
    <p class="soft">Two names on one box means one list with two names.</p></div>`;
  const slider = $("input[type=range]", root), lines = code.split("\n");
  const show = (to) => {
    i = Math.min(last, Math.max(0, to));
    const p = at(r.pip, i).line, q = at(r.real, i).line;
    $(".walk-code", root).innerHTML = lines.map((l, k) => `<div class="${p === k + 1 ? "at-pip" : ""} ${q === k + 1 ? "at-real" : ""}"><span>${k + 1}</span><code>${esc(l) || " "}</code>${p === k + 1 && p !== q ? "<em>Pip</em>" : ""}${q === k + 1 && p !== q ? "<em>Python</em>" : ""}</div>`).join("");
    $("[data-mind=pip]", root).innerHTML = memory(at(r.pip, i), at(r.real, i));
    $("[data-mind=real]", root).innerHTML = memory(at(r.real, i), at(r.pip, i));
    $(".walk-story", root).textContent = story();
    slider.value = i;
    slider.setAttribute("aria-valuetext", `Step ${i + 1} of ${last + 1}`);
    $("[data-go='-1']", root).disabled = i === 0;
    $("[data-go='1']", root).disabled = i === last;
  };
  root.querySelectorAll("[data-go]").forEach((b) => { b.onclick = () => { sound("tap"); show(i + Number(b.dataset.go)); }; });
  const jump = $("[data-split]", root);
  if (jump) jump.onclick = () => show(r.split);
  slider.oninput = () => show(Number(slider.value));
  show(fromSplit ? r.split ?? 0 : 0);
}

// ---- home ------------------------------------------------------------
function home() {
  const total = data.cases.length;
  const suggested = saved.pre ? saved.pre.map((r, i) => (r.correct || saved.solved[i] ? null : i)).filter((i) => i !== null) : [];
  const count = Object.keys(saved.solved).length;
  const open = suggested[0] ?? data.cases.findIndex((_, i) => !saved.solved[i]);
  const next = !saved.pre && !count ? '<a class="button primary" href="#check-pre">Take the short check</a><a class="button" href="#tour">Watch a case solve itself</a>'
    : count < total ? `<a class="button primary" href="#case-${open}">Open the next case</a>${saved.pre && count && !saved.post ? '<a class="button" href="#check-post">Take the after check</a>' : ""}`
      : saved.pre && !saved.post ? '<a class="button primary" href="#check-post">Take the after check</a>' : '<a class="button primary" href="#mystery">Try a mystery</a>';
  world("blue");
  const note = `${count ? `${count} of ${total} solved.` : "Walk with Pip, and open any that you like."}${suggested.length ? ` Your check suggests starting with ${esc(data.cases[suggested[0]].title)}.` : ""}`;
  draw(`${toyHtml(next)}
    <section class="split-story" id="story"><div class="pinned"><div class="page"><h2></h2><div class="story-code" aria-hidden="true"></div>
      <div class="minds"><div class="pips"><h3>In Pip's head</h3><div></div></div><div class="pythons"><h3>In real Python</h3><div></div></div></div></div><a class="button story-try" href="#lab">Try your own code in both heads</a><div class="actor pip-actor" aria-hidden="true">${body("sure")}</div><div class="actor snake-actor" aria-hidden="true">${snake}</div></div></section>
    ${streetHtml(data.cases, saved.solved, starsFor, note)}
`);
  toy($(".toy"), { sound });
  street($("#street"));
  story();
}

// Four lines of code, run in two heads at once while you scroll.
const STORY = FRONT.story.code;
const BEATS = ["Same code. Two heads.", "So far, they agree.", "Pip makes a copy. Python doesn't.", "Now one list grows.", "And that's why Pip is wrong."];
function story() {
  const { pip: a, real: b } = FRONT.story, root = $("#story");
  let at = -1;
  scrolled(root, (p) => {
    const i = Math.min(4, Math.floor(p * 5));
    if (i === at) return;
    at = i;
    $("h2", root).textContent = BEATS[i];
    root.dataset.beat = i;
    $(".pip-actor", root).innerHTML = body(i === 4 ? "puzzled" : i > 1 ? "open" : "sure");
    $(".story-code", root).innerHTML = STORY.split("\n").map((l, k) => `<code class="${k === i - 1 ? "now" : k < i ? "ran" : ""}">${esc(l)}</code>`).join("");
    $(".pips > div", root).innerHTML = memory(a[i], b[i]);
    $(".pythons > div", root).innerHTML = memory(b[i], a[i]);
  });
}

// ---- did it last? ----------------------------------------------------
const DAY = 864e5, WEEK = 7;
const daysSince = (t) => (t ? Math.floor((Date.now() - t) / DAY) : null);
function download(name, type, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// A calendar file, because this app has no account and no way to send a reminder.
function remind() {
  const day = (t) => { const d = new Date(t); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; };
  const at = Math.max(Date.now() + DAY, (saved.postAt ?? Date.now()) + WEEK * DAY);
  download("debugpip-reminder.ics", "text/calendar", ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DebugPip//EN", "BEGIN:VEVENT", `UID:debugpip-${at}@debugpip`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${day(at)}`, `DTEND;VALUE=DATE:${day(at + DAY)}`, "SUMMARY:DebugPip: did it last?",
    `DESCRIPTION:Ten new questions\\, in the same browser as before: ${location.origin}${location.pathname}#check-later`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"));
}
const lasting = () => {
  if (!saved.post || saved.later) return "";
  const days = daysSince(saved.postAt), due = days === null || days >= WEEK;
  return `<section class="last-check"><h2 class="big">${due ? "Did it last?" : "See you in a week."}</h2><p>${due ? "Ten new questions, to see whether the old beliefs crept back." : `Right after practice, anyone can look good. ${days ? `It's been ${plural(days, "day")}.` : "You finished today."} Come back after a week for ten new questions.`}</p>
    <div class="row"><a class="button ${due ? "primary" : ""}" href="#check-later">${due ? "Take the later check" : "Take it now anyway"}</a>${due ? "" : '<button id="remind">Save a calendar reminder</button>'}</div></section>`;
};

// ---- before / after check -------------------------------------------
function check(when) {
  const items = data.check[when];
  world("pink");
  draw(`${band({ pre: "Before you start", post: "After the cases", later: "Did it last?" }[when], "Write exactly what each program prints. Don't run them anywhere; a wrong answer is useful here.", DOODLES.exam)}
    <form class="page exam"><div class="questions">${items.map((q, i) => `<div><pre class="code">${esc(q)}</pre><label for="q${i}">This prints</label><textarea id="q${i}" rows="3" spellcheck="false" autocapitalize="off"></textarea><label class="sure"><input type="checkbox" id="s${i}"><span>I'm sure</span></label></div>`).join("")}</div>
    <div class="watching" aria-hidden="true">${body("open")}<p class="says">Ten questions. I got all of these right.</p></div>
    <p class="no" role="alert"></p><button class="primary">Finish check</button></form>`);
  const COUNTS = ["Ten questions. I got all of these right.", "One down.", "Two. Still easy.", "Three. I'd have been faster.", "Four.", "Halfway. I'm hungry.", "Six.", "Seven. Lucky number.", "Eight.", "Nine. Nearly.", "That's ten. Hand it in."];
  $("form").oninput = () => { $(".watching .says").textContent = COUNTS[items.filter((_, i) => $(`#q${i}`).value.trim()).length]; };
  app.querySelectorAll(".sure input").forEach((x) => { x.onchange = () => sound(x.checked ? "proven" : "tap"); });
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const answers = items.map((_, i) => $(`#q${i}`).value);
    const empty = answers.findIndex((a) => !a.trim());
    if (empty >= 0) { $("[role=alert]").textContent = `Question ${empty + 1} is empty. Take your best guess.`; $(`#q${empty}`).focus(); return; }
    saved[when] = ask("mark_check", when, answers).map((m, i) => ({ ...m, sure: $(`#s${i}`).checked }));
    if (when === "post") saved.postAt = Date.now();
    if (when === "later") saved.laterDays = daysSince(saved.postAt);
    save();
    location.hash = when === "pre" ? "#ready" : "#results";
  };
}

function ready() {
  if (!saved.pre) { location.hash = "#check-pre"; return; }
  const shared = saved.pre.filter((r) => r.matches).length;
  const first = Math.max(0, saved.pre.findIndex((r) => !r.correct));
  world("pink");
  draw(`<section class="page stack intro">${pip(shared ? "sure" : "puzzled", shared ? "Hey, we think alike!" : "You're tough. Teach me?")}
    <h1>${right(saved.pre)} of ${saved.pre.length} right</h1>
    <p class="lead">${shared ? `${shared} of your answers ${shared === 1 ? "is" : "are"} exactly what Pip would say, so you may share ${shared === 1 ? "a belief" : "some beliefs"}. The cases will show you which.` : "None of your answers match Pip's mistakes. The cases will test whether you can explain why."}</p>
    <a class="button primary" href="#case-${first}">Open ${esc(data.cases[first].title)}</a></section>`);
}

// ---- a case, or a mystery --------------------------------------------
function playCase(n, made = null, show = false) {
  const double = String(n)[0] === "d", mystery = double || String(n)[0] === "m";
  const limit = double ? DOUBLE_PROGRAMS : MYSTERY_PROGRAMS, size = double ? data.beliefs.length * (data.beliefs.length + 1) / 2 : data.beliefs.length;
  const c = mystery ? { title: `${double ? "Double trouble" : "Mystery"} ${n.slice(1)}`, intro: `This Pip has ${double ? "two wrong beliefs at once" : "one wrong belief"}. You have ${limit} programs to find ${double ? "both" : "it"}, and a wrong accusation costs you one.`, starter: "a = [1, 2]\nprint(a)", hints: [] }
    : made ? { ...made, hints: [], transfer: ask("transfer", n) } : data.cases[n];
  if (!c) { location.hash = "#home"; return; }
  const s = { step: 0, probes: [], out: new Set(), hints: 0, guess: null, tries: 0, wrong: 0, proofs: [], left: size, trail: [], news: "" };
  const STEPS = mystery ? ["Probe", "Accuse"] : ["Probe", "Diagnose", "Teach", "Prove"];
  const budget = () => limit - s.probes.length - s.wrong;

  draw(`<div class="case-top">${band(esc(c.title), esc(c.intro), '<ol class="steps" aria-label="Steps"></ol>')}<div class="page set" aria-hidden="true">${place(mystery || made ? "house" : n)}</div></div>
    <div class="page bench"><div id="work"></div>
    <div class="side"><div id="pip" aria-live="polite">${bigPip("sure", "")}</div><div id="line-up" role="status"></div><div id="book"></div></div><div id="diag"></div></div>`);
  world(mystery ? "night" : "blue");
  const set = $(".set");
  const enliven = () => { set.classList.add("near"); clearTimeout(set.rest); set.rest = setTimeout(() => set.classList.remove("near"), 4200); };
  enliven();
  set.onpointerenter = enliven;
  const think = mind($(".skull canvas"), size);

  const mood = (m, words) => setMood($("#pip"), m, words);
  const steps = () => { $(".steps").innerHTML = STEPS.map((t, i) => `<li class="${i < s.step ? "past" : ""}" ${i === s.step ? 'aria-current="step"' : ""}>${t}</li>`).join(""); };
  const lineUp = () => {
    think(s.left);
    $("#line-up").innerHTML = `<p><strong class="count">${s.left}</strong><span>${s.left === 1 ? `${double ? "combination" : "idea"} fits your evidence. Accuse it.` : `of ${size} ${double ? "combinations" : "ideas"} could be in Pip's head.`} ${s.news}</span></p>${mystery ? `<p class="left">${plural(Math.max(0, budget()), "program")} left</p>` : ""}`;
  };
  const book = (fresh = -1) => {
    $("#book").innerHTML = s.probes.length ? s.probes.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => `<div class="entry"><h3>Program ${i + 1}</h3><pre class="ran">${esc(p.code)}</pre>
      <div class="answers"><div class="pip-says"><p>Pip predicts</p><pre class="hand ${fresh === i ? "write" : ""}">${esc(shown(p.pip))}</pre></div>
      ${p.checked ? `<div class="python-says ${p.pip === p.real ? "agrees" : ""}"><p>Python prints</p><pre class="hand">${esc(shown(p.real))}</pre></div>` : `<button data-check="${i}">Check with real Python</button>`}</div></div>`).join("")
      : "";
    app.querySelectorAll("[data-check]").forEach((b) => {
      b.onclick = () => {
        const p = s.probes[b.dataset.check];
        p.checked = true;
        book();
        lean(snake, shown(p.real), p.pip === p.real);
        if (p.pip !== p.real) { sound("wrong"); mood("puzzled", s.step === 0 ? "Huh? But I followed the rules." : "That's not what I expected."); } else mood("sure", "Told you.");
      };
    });
  };

  const probing = () => {
    s.step = 0; steps();
    $("#work").innerHTML = `<div><label for="code">Write a program for Pip</label>
      <textarea id="code" class="editor" rows="9" spellcheck="false" autocapitalize="off">${esc(s.draft ?? c.starter)}</textarea>${snippets}
      <p class="no" id="err" role="alert"></p>
      <div class="row"><button class="primary" id="run">Ask Pip</button>${c.hints.length ? '<button class="quiet" id="hint">Show a hint</button>' : ""}<span class="soft keys">or Ctrl + Enter</span></div>
      <ul id="hints"></ul></div>`;
    editor($("#code"));
    wireSnippets($("#work"), $("#code"));
    if (c.hints.length) $("#hint").onclick = () => {
      s.hints++;
      $("#hints").innerHTML = c.hints.slice(0, s.hints).map((h) => `<li>${esc(h)}</li>`).join("");
      if (s.hints >= c.hints.length) { $("#hint").disabled = true; $("#hint").textContent = "No more hints"; }
    };
    const go = () => {
      const code = $("#code").value;
      s.draft = code;
      if (s.probes.some((p) => p.code === code)) { $("#err").textContent = "Pip has already answered that one. Change something."; return; }
      const r = ask("probe", n, code);
      $("#err").textContent = r.ok ? "" : r.message;
      if (!r.ok) return;
      feed($("#code"), $(".skull"));
      s.probes.push({ code, ...r, checked: false });
      const before = s.left;
      s.left = ask("suspects", n, s.probes.map((p) => p.code));
      s.trail.push(s.left);
      s.news = before === s.left ? "That program didn't rule any out." : `That program ruled out ${before - s.left}.`;
      sound("ask");
      book(s.probes.length - 1); lineUp(); diagnose();
      mood("sure", ["Easy.", "Got it.", "Definitely this.", "I'm sure."][s.probes.length % 4]);
      if (mystery && budget() <= 0) $("#run").disabled = true;
    };
    $("#run").onclick = go;
    $("#code").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !$("#run").disabled) { e.preventDefault(); go(); } });
    diagnose();
  };

  const diagnose = (note = "") => {
    if (!s.probes.length) { $("#diag").innerHTML = '<p class="soft">Ask Pip about at least one program, then say what Pip believes.</p>'; return; }
    s.step = Math.max(s.step, 1); steps();
    $("#diag").innerHTML = `<form class="stack"><h2>What does Pip believe?</h2><fieldset><legend>${double ? "Choose two. Your evidence has to rule out every other combination." : "Your evidence has to rule out every other belief."}</legend>
      ${data.beliefs.map((b) => `<label class="belief ${s.out.has(b.id) ? "out" : ""}" style="--c:${colorOf(b.id)}"><input type="${double ? "checkbox" : "radio"}" name="b" value="${b.id}" ${s.guess === b.id || (double && s.guess?.includes(b.id)) ? "checked" : ""} ${s.out.has(b.id) ? "disabled" : ""}><span>${esc(b.text)}</span></label>`).join("")}</fieldset>
      <div role="status">${note}</div><button class="primary">Accuse</button></form>`;
    app.querySelectorAll("[name=b]").forEach((r) => {
      r.onchange = () => {
        if (!double) { s.guess = r.value; return; }
        s.guess = [...(s.guess || []).filter((g) => g !== r.value), ...(r.checked ? [r.value] : [])].slice(-2);
        app.querySelectorAll("[name=b]").forEach((x) => { x.checked = s.guess.includes(x.value); });
      };
    });
    $("#diag form").onsubmit = (e) => {
      e.preventDefault();
      if (!s.guess || (double && s.guess.length < 2)) { diagnose(`<p class="note bad">Choose ${double ? "two beliefs" : "a belief"} first.</p>`); return; }
      const r = ask("diagnose", n, s.probes.map((p) => p.code), s.guess);
      const stuck = mystery && budget() <= 0;
      s.tries++;
      if (r.verdict === "ruled_out") {
        if (!double) s.out.add(s.guess);
        s.guess = null; s.wrong++;
        stamp("Ruled out", true); sound("wrong");
        if (stuck) { endMystery(false); return; }
        lineUp();
        if (mystery && budget() <= 0) $("#run").disabled = true;
        diagnose(`<div class="note bad"><p>Program ${r.probe + 1} rules that out. Someone who believed ${double ? "those two" : "it"} would predict:</p><pre>${esc(shown(r.would))}</pre><p>Pip predicted:</p><pre>${esc(shown(r.pip))}</pre></div>`);
      } else if (r.verdict === "not_enough") {
        if (stuck) { endMystery(false); return; }
        diagnose(`<p class="note">That fits so far, but so ${r.others === 1 ? "does 1 other" : "do"} ${r.others === 1 ? (double ? "combination" : "belief") : `${r.others} other ${double ? "combinations" : "beliefs"}`}. Write a program where ${double ? "each one" : "it"} would make Pip slip up.</p>`);
      } else if (mystery) { endMystery(true); } else { stamp("Proven"); sound("proven"); mood("puzzled", "I do think that. Isn't it true?"); teaching(); }
    };
  };

  // How good were the experiments? Each circle is the number of ideas still standing.
  const review = () => {
    const cut = s.trail.map((left, i) => (s.trail[i - 1] ?? size) - left), best = cut.indexOf(Math.max(...cut)), idle = cut.filter((k) => !k).length;
    const words = s.trail.length === 1 ? "One program was enough. That's as sharp as an experiment gets."
      : `Program ${best + 1} did the most work: it ruled out ${cut[best]}.${idle ? ` ${idle === 1 ? "One program" : `${idle} programs`} ruled out nothing, because every idea left predicted the same output.` : ""}${double || s.left > 1 ? "" : " Next time, try to do it in one."}`;
    return `<section class="review"><h3>Your experiments</h3><ol>${[size, ...s.trail].map((left, i) => `<li><b style="--r:${(Math.sqrt(left / size)).toFixed(2)}">${left}</b><span>${i ? `Program ${i}` : "Start"}</span></li>`).join("")}</ol><p>${words}</p></section>`;
  };

  // Which of Pip's beliefs each program ruled out.
  const board = () => {
    const rows = ask("board", n, s.probes.map((p) => p.code));
    return `<details class="board"><summary>See your evidence board</summary><div class="scroll"><table><thead><tr><th scope="col">Belief</th>${s.probes.map((_, i) => `<th scope="col">Program ${i + 1}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r) => `<tr class="${r.fits.every(Boolean) ? "culprit" : ""}"><th scope="row">${esc(beliefText(r.id))}</th>${r.fits.map((f) => `<td class="${f ? "" : "soft"}">${f ? "Fits" : "Ruled out"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  };

  const endMystery = (won) => {
    const ids = [ask("belief_of", n)].flat(), used = s.probes.length;
    if (!saved.mystery[n]) { saved.mystery[n] = { won, programs: used }; save(); }
    s.step = STEPS.length; steps();
    $("#diag").innerHTML = "";
    world(won ? "lime" : "night");
    $("#line-up").innerHTML = "";
    if (won) { stamp("Caught"); sound("solved"); think("right"); burst($("#pip")); }
    mood(won ? "learned" : "sure", won ? "You read my mind." : "Ha! Nobody will ever know.");
    const url = `${location.origin}${location.pathname}#${double ? "double" : "mystery"}-${n.slice(1)}`;
    const brag = won ? `I worked out ${double ? "both things" : "what"} Pip gets wrong in ${plural(used, "program")}. Can you?` : "This Pip beat me. Can you work out what it gets wrong?";
    $("#work").innerHTML = `<div class="stack"><h2>${won ? `Caught in ${plural(used, "program")}` : "Pip got away"}</h2><p>${won ? "" : "Out of programs. "}${double ? "These were the beliefs. Rub them out." : "This was the belief. Rub it out."}</p>${ids.map(rub).join("")}${s.probes.length ? review() : ""}${double ? "" : board()}
      <div class="row"><a class="button primary" href="#${double ? "double" : "mystery"}-${1000 + Math.floor(Math.random() * 9000)}">Another ${double ? "double" : "mystery"}</a><button id="share">Challenge a friend</button><a class="button quiet" href="#mystery">All mysteries</a></div><p id="shared" role="status"></p></div>`;
    ids.forEach(wireRub);
    $("#share").onclick = () => copy(`${brag} ${url}`, $("#shared"), "Copied. Paste it to a friend and they'll get the same Pip.");
    $(".bench").scrollIntoView({ block: "start" });
  };

  const teaching = () => {
    s.step = 2; steps(); world("night");
    $("#diag").innerHTML = "";
    $("#line-up").innerHTML = "<p>One idea left in there, and it's wrong.</p>";
    const last = s.probes[s.probes.length - 1].code;
    $("#work").innerHTML = `<form class="stack"><p class="note good">Proven. Pip believes: <strong>${esc(beliefText(s.guess))}</strong>.</p>
      <h2>Change Pip's mind</h2>
      <div><label for="tc">A program Pip gets wrong</label><textarea id="tc" class="editor" rows="7" spellcheck="false" autocapitalize="off">${esc(last)}</textarea><p class="field-note" id="n-example"></p></div>
      <button type="button" id="inside">Step inside Pip's head</button><div id="walk"></div>
      <div><label for="to">What Python really prints</label><textarea id="to" rows="3" spellcheck="false" autocapitalize="off"></textarea><p class="field-note" id="n-output"></p></div>
      <div><label for="tr">Why, in your own words</label><textarea id="tr" class="prose" rows="4" placeholder="Explain the real rule to Pip"></textarea><p class="field-note" id="n-reason"></p></div>
      <button class="primary" id="teach">Teach Pip</button></form>`;
    editor($("#tc"));
    $("#inside").onclick = () => { walker($("#walk"), $("#tc").value, s.guess); $("#inside").textContent = "Start the walk again"; };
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
      sound("wrong");
      mood("puzzled", failed > 1 ? "I'm close, but not there yet." : "I don't quite follow.");
    };
  };

  const proving = () => {
    s.step = 3; steps(); world("lime");
    const i = s.proofs.length;
    if (i === c.transfer.length) { finish(); return; }
    if (i === 0) { sound("solved"); mood("learned", "Oh! Quick, rub out the old idea."); think("right"); $("#line-up").innerHTML = ""; }
    $("#work").innerHTML = `<form class="stack">${i === 0 ? rub(s.guess) : ""}<h2>${i === 0 ? "Pip gets it. Do you?" : "One more"}</h2><p>Predict this new program before Pip answers.</p>
      <pre class="code">${esc(c.transfer[i])}</pre><div><label for="pa">This prints</label><textarea id="pa" rows="3" spellcheck="false" autocapitalize="off"></textarea></div>
      <div role="status"></div><button class="primary">Compare with Pip</button></form>`;
    if (i === 0) wireRub(s.guess);
    $(".bench").scrollIntoView({ block: "start" });
    $("#pa").focus({ preventScroll: true });
    $("#work form").onsubmit = (e) => {
      e.preventDefault();
      if (!$("#pa").value.trim()) { $("#work [role=status]").innerHTML = '<p class="note bad">Write your prediction first.</p>'; return; }
      const r = ask("mark", c.transfer[i], $("#pa").value);
      s.proofs.push(r.correct);
      sound(r.correct ? "proven" : "wrong");
      $("#work [role=status]").innerHTML = `<div class="note ${r.correct ? "good" : "bad"}"><p>${r.correct ? "You and Pip agree, and Python does too:" : `Not this time.${r.matches ? ` Your answer fits this belief: ${esc(beliefText(r.matches))}.` : ""} Pip and Python both say:`}</p><pre>${esc(shown(r.real))}</pre></div>`;
      $("#pa").readOnly = true;
      const b = $("#work form button");
      b.textContent = i + 1 < c.transfer.length ? "Next program" : "Close the case";
      $("#work form").onsubmit = (ev) => { ev.preventDefault(); proving(); };
      b.focus();
    };
  };

  const finish = () => {
    const known = s.proofs.filter(Boolean).length;
    const result = { programs: s.probes.length, accusations: s.tries, hints: s.hints, transfer: known, reason: s.reason };
    if (!made && !show && (!saved.solved[n] || starsFor(result) >= starsFor(saved.solved[n]))) saved.solved[n] = result;
    save();
    s.step = STEPS.length; steps();
    stamp("Case closed"); sound("solved"); burst($("#pip"));
    mood("learned", "Thanks. I won't forget that.");
    const next = data.cases.findIndex((_, i) => !saved.solved[i]);
    $("#work").innerHTML = `<div class="stack"><div class="earned-now">${made ? "" : sticker(n, true)}<div><h2>Case closed</h2>${stars(starsFor(result))}</div></div>
      <p>You needed ${plural(s.probes.length, "program")} and ${plural(s.tries, "accusation")}, and predicted ${known} of ${s.proofs.length} new programs.${starsFor(result) < 3 ? " For three stars, use no hints and predict both new programs." : ""}</p>
      <p>What you taught Pip:</p><p class="note good">${esc(s.reason)}</p>${review()}${board()}
      <div class="row">${made ? '<a class="button primary" href="#make">Make your own case</a>' : next >= 0 ? `<a class="button primary" href="#case-${next}">Open ${esc(data.cases[next].title)}</a>` : `<a class="button primary" href="${saved.pre ? "#check-post" : "#mystery"}">${saved.pre ? "Take the after check" : "Try a mystery"}</a>`}<a class="button" href="#notebook">Open your notebook</a></div></div>`;
    $(".bench").scrollIntoView({ block: "start" });
  };

  mood("sure", mystery ? "You'll never work me out." : "Ask me anything. I'm good at this.");
  book(); lineUp(); probing();
  if (show) tour({ $, done: (finished) => { if (finished) { $("#pa").focus({ preventScroll: true }); } else location.hash = "#case-2"; } });
}

// ---- mystery mode ----------------------------------------------------
const today = () => { const now = new Date(); return 1000 + ((now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate()) * 37) % 9000; };
function mysteries() {
  const played = Object.entries(saved.mystery).filter(([k]) => k[0] === "m").map(([, v]) => v), won = played.filter((m) => m.won);
  const done = saved.mystery[`m${today()}`];
  world("night");
  draw(`${attic}${band("Who's there?", `Mystery Pip, with no story and no hints. This one has one of ${data.beliefs.length} wrong beliefs, and you have ${MYSTERY_PROGRAMS} programs to prove which.`,
    `<div class="row"><a class="button primary" href="#mystery-${today()}">${done ? "Replay today's mystery" : "Play today's mystery"}</a><a class="button" href="#mystery-${1000 + Math.floor(Math.random() * 9000)}">Play a random one</a></div>${played.length ? `<p class="so-far"><strong>${won.length} of ${played.length}</strong> mysteries solved.${won.length ? ` Your best took ${plural(Math.min(...won.map((m) => m.programs)), "program")}.` : ""}</p>` : ""}<p class="hand" id="spotted" role="status">Someone's hiding in here. Move your torch.</p>`)}
    ${rooms.lineupHtml()}${rooms.lockHtml(1000 + Math.floor(Math.random() * 9000))}${rooms.twiceHtml(DOUBLE_PROGRAMS)}`);
  rooms.lineup(); rooms.lock(); rooms.twice();
  shine($(".attic"), (times) => { $("#spotted").textContent = times === 1 ? "You found Pip. Pip hates the light." : `You've found Pip ${times} times.`; sound("ask"); });
}

// ---- mistake finder --------------------------------------------------
const SAMPLES = [["A shared list", "a = [1, 2]\nb = a\nb.append(3)\nprint(a)", "[1, 2]"], ["A division", "total = 7\nprint(total / 2)", "3"], ["A condition", 'day = "mon"\nif day == "sat" or "sun":\n    print("rest")\nelse:\n    print("work")', "work"]];
function finder() {
  world("lime");
  draw(`${toolTop("finder", band("Every wrong answer has a reason.", "Give the mistake finder a program and what the student said it prints. It tells you which belief would lead them there.", rail("finder")))}
    <div class="page bench"><form id="find" class="stack">
      <div class="chips" role="group" aria-label="Load an example">${SAMPLES.map(([t], i) => `<button type="button" data-sample="${i}">${t}</button>`).join("")}</div>
      <div><label for="fc">The program</label><textarea id="fc" class="editor" rows="8" spellcheck="false" autocapitalize="off"></textarea></div>
      <div><label for="fa">The student's answer</label><textarea id="fa" rows="3" spellcheck="false" autocapitalize="off"></textarea></div>
      <p class="no" role="alert"></p><button class="primary">Find the mistake</button></form>
      <div id="found" aria-live="polite">${pip("open", "Show me. I know every wrong idea there is.")}</div></div>`);
  const load = (i) => { $("#fc").value = SAMPLES[i][1]; $("#fa").value = SAMPLES[i][2]; };
  app.querySelectorAll("[data-sample]").forEach((b) => { b.onclick = () => { load(b.dataset.sample); $("#find").requestSubmit(); }; });
  $("#find").onsubmit = (e) => {
    e.preventDefault();
    const code = $("#fc").value, r = ask("find_mistake", code, $("#fa").value);
    $("[role=alert]").textContent = r.ok ? "" : r.message;
    if (!r.ok) return;
    sound(r.matches.length ? "proven" : "tap");
    const real = `<p>Python really prints:</p><pre class="code">${esc(r.real)}</pre>`;
    $("#found").innerHTML = `<div class="stack">${r.correct ? `${pip("learned", "That's right!")}<p>This answer is correct, so there's no mistake to find.</p>`
      : r.matches.length ? `${pip("puzzled", "I'd have said that too.")}<h2>${r.matches.length === 1 ? "One belief explains this" : `${r.matches.length} beliefs explain this`}</h2>${r.matches.map((id) => `<div class="found"><p class="hand struck">${esc(beliefText(id))}</p><p class="hand">${esc(belief(id).rule)}</p><pre class="fix">${esc(belief(id).fix)}</pre></div>`).join("")}${real}<h2>See where it goes wrong</h2><div id="walk"></div>`
        : `${pip("thinking", "Hmm. Not one of mine.")}<p>None of the ${data.beliefs.length} beliefs leads to this answer. It could be a slip, two mistakes at once, or a belief Pip doesn't know.</p>${real}`}</div>`;
    if (r.matches.length) walker($("#walk"), code, r.matches[0], true);
    if (innerWidth <= 860) $("#found").scrollIntoView({ block: "start" });
  };
}

// ---- notebook: stickers, rules and results ---------------------------
function notebook(first = 0) {
  const { pre, post, later, solved } = saved, total = data.cases.length, count = Object.keys(solved).length;
  const unsure = [pre, post, later].map((r) => (r ? r.filter((x) => x.sure && !x.correct).length : null)), rated = [pre, post, later].some((r) => r?.some((x) => x.sure));
  const title = pre && post ? `<span class="graded">${[["before", pre], ["after", post], ["later", later]].filter(([, r]) => r).map(([when, r]) => `<span class="grade"><b role="img" aria-label="${right(r)} of ${r.length}">${right(r)}/${r.length}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" vector-effect="non-scaling-stroke" d="M62 6C24 0 2 24 5 54S34 98 62 93 99 62 94 36 66 4 34 10"/></svg></b> ${when}</span>`).join(" ")}</span>` : "Your notebook";
  // One case, told in a sentence or two.
  const said = (r, when) => (!r ? "" : ` ${when} you got it ${r.correct ? "right" : `wrong${r.matches ? ", exactly as Pip would" : ""}${r.sure ? ", and you were sure" : ""}`}.`);
  const line = (c, i) => `<li><a href="#case-${i}">${esc(c.title)}</a><span>${said(pre?.[i], "Before,")}${said(post?.[i], "After,")}${said(later?.[i], saved.laterDays ? `${plural(saved.laterDays, "day")} later,` : "Later,")}${solved[i] ? ` You closed it with ${plural(solved[i].programs, "program")} and predicted ${solved[i].transfer} of 2 new ones.` : " Not closed yet."}</span></li>`;
  const checks = !pre && !count ? '<a class="button primary" href="#check-pre">Take the short check</a>' : pre && !post ? '<a class="button primary" href="#check-post">Take the after check</a>' : "";
  world("pink");
  draw(`${band(title, count ? `${count} of ${total} cases closed.` : "Solve a case to earn its sticker and write its rule here.", DOODLES.notes)}
    <div class="page">${rooms.padHtml([
      ["Stickers", `<ol class="stickers">${data.cases.map((c, i) => `<li><a href="#case-${i}">${sticker(i, solved[i])}<span>${esc(c.title)}</span></a></li>`).join("")}</ol>`],
      ["Rules", count ? `<h2>Rules you taught Pip</h2><div class="rules">${data.cases.map((c, i) => {
        if (!solved[i]) return "";
        const b = belief(ask("belief_of", i));
        return `<article><p class="struck">${esc(b.text)}</p><p class="hand">${esc(b.rule)}</p><pre class="fix">${esc(b.fix)}</pre>${solved[i].reason ? `<p class="soft">You said: ${esc(solved[i].reason)}</p>` : ""}<a href="#lab-${b.id}">Run it in both heads</a></article>`;
      }).join("")}</div>` : `${pip("sure", "Nothing to write down. I already know everything.")}<p class="lead">Every rule you teach Pip gets written here, in your own words.</p><a class="button primary" href="#case-0">Teach Pip the first one</a>`],
      ["Your head", `<h2>What was in your head</h2>${rooms.headsHtml()}${rated ? `<p class="sure-line">Sure, but wrong: <strong>${unsure[0] ?? "not taken"}</strong> before${post ? `, <strong>${unsure[1]}</strong> after` : ""}${later ? `, <strong>${unsure[2]}</strong> later` : ""}. Being sure and wrong points to a real misconception, not a slip.</p>` : ""}<div class="row">${checks}</div>${lasting()}`],
      ["Report", `<h2>The whole story</h2><ol class="report">${data.cases.map(line).join("")}</ol><div class="row"><button id="csv">Download as CSV</button><button class="quiet" id="reset">Clear my results</button></div><p class="soft">Results stay in this browser. Nothing is sent anywhere.</p>`],
    ])}</div>`);
  rooms.pad(first, [null, null, rooms.heads]);
  $("#csv").onclick = () => {
    const mark = (r) => (!r ? "" : r.correct ? "right" : r.matches ? `misconception:${r.matches}` : "wrong");
    const rows = [["case", "before", "after", "programs", "accusations", "hints", "transfer_correct", "before_sure", "after_sure", "later", "later_sure", "days_later"],
      ...data.cases.map((c, i) => [c.title, mark(pre?.[i]), mark(post?.[i]), solved[i]?.programs ?? "", solved[i]?.accusations ?? "", solved[i]?.hints ?? "", solved[i]?.transfer ?? "", pre?.[i]?.sure ?? "", post?.[i]?.sure ?? "", mark(later?.[i]), later?.[i]?.sure ?? "", later ? saved.laterDays ?? "" : ""])];
    download("debugpip-results.csv", "text/csv", rows.map((r) => r.join(",")).join("\n"));
  };
  if ($("#remind")) $("#remind").onclick = remind;
  let sure = false;
  $("#reset").onclick = (e) => {
    if (!sure) { sure = true; e.target.textContent = "Clear everything? Press again"; return; }
    saved = blank(); save(); notebook(3);
  };
}

// ---- sound -----------------------------------------------------------
const speaker = document.getElementById("sound");
const showSound = () => speaker.setAttribute("aria-pressed", !!prefs.sound);
speaker.onclick = () => { prefs.sound = !prefs.sound; store("debugpip-prefs", prefs); showSound(); sound("proven"); };
showSound();

// ---- routing and start ----------------------------------------------
const h0 = () => location.hash.slice(1);
// The front page needs no Python. Everything else waits for it here.
function waiting() {
  world("night");
  draw(failed ? `<div class="page loading">${body("puzzled")}<h1>Pip couldn't wake up.</h1><p>${location.protocol === "file:" ? "Open this folder through a local web server: run <strong>python -m http.server</strong> here, then visit localhost:8000." : "Check your internet connection, then try again."}</p><button class="primary" onclick="location.reload()">Try again</button></div>`
    : `<div class="page loading">${sleeper}<h1>Waking Pip up</h1><p role="status">The first visit downloads Python, so it can take a few seconds.</p></div>`);
}

function route() {
  document.querySelector(".top").removeAttribute("style");
  if (!py && !["", "home"].includes(h0())) { waiting(); finishPage(h0()); return; }
  const h = location.hash.slice(1);
  if (/^case-\d+$/.test(h)) playCase(Number(h.slice(5)));
  else if (/^mystery-\d{4}$/.test(h)) playCase(`m${h.slice(8)}`);
  else if (/^double-\d{4}$/.test(h)) playCase(`d${h.slice(7)}`);
  else if (h === "tour") playCase(2, null, true);
  else if (h.startsWith("made-")) {
    const made = unpack(h.slice(5), data.beliefs.length);
    if (made) playCase(`c${made.b}`, made); else { world("night"); draw(`<div class="page intro stack">${pip("puzzled", "I can't read this one.")}<h1>That link is broken.</h1><p class="lead">Part of it may have been cut off. Ask for it again, or make your own case.</p><a class="button primary" href="#make">Make a case</a></div>`); }
  }
  else if (h === "lab" || h.startsWith("lab-")) rooms.lab(h.slice(4));
  else ({ teachers: rooms.teachers, quiz: desk.quiz, xray: desk.xray, scan: desk.scan, make: desk.make, "check-pre": () => check("pre"), "check-post": () => check("post"), "check-later": () => (saved.post ? check("later") : (location.hash = "#notebook")), ready, finder, notebook: () => notebook(), results: () => notebook(2), mystery: mysteries }[h] || home)();
  const section = /^(mystery|double)/.test(h) ? "#mystery" : ["teachers", "finder", "xray", "quiz", "scan", "make"].includes(h) ? "#teachers" : ["notebook", "results"].includes(h) ? "#notebook" : "#home";
  document.querySelectorAll(".top nav a").forEach((a) => (a.getAttribute("href") === section ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  finishPage(h);
  window.scrollTo(0, 0);
}

// The floor sits under every page except the ones where you're busy working.
const foot = document.getElementById("floor");
function finishPage(h) {
  const busy = /^(case|made|check|ready|tour|mystery-|double-)/.test(h) && !!py || (!py && !["", "home"].includes(h));
  foot.hidden = busy;
  foot.classList.remove("up");
  if (!busy) rooms.floor(foot, line.show);
}

// Everything the site can do, for the blind.
function features() {
  const { pre, post, solved } = saved, count = Object.keys(solved).length, next = data.cases.findIndex((_, i) => !solved[i]);
  const check = !pre ? ["#check-pre", "Take the short check", "Ten questions, before you start"] : !post ? ["#check-post", "Take the after check", "See what changed"] : ["#check-later", "Did it last?", "Ten new questions, a week on"];
  const random = 1000 + Math.floor(Math.random() * 9000);
  return [["Play", [next >= 0 ? [`#case-${next}`, count ? "Open the next case" : "Open the first case", data.cases[next].title] : ["#home", "Pip's street", "All ten cases solved"], ["#tour", "Watch a case solve itself", "One minute, no hands"], [`#mystery-${today()}`, "Today's mystery", "The same Pip for everyone"], [`#double-${random}`, "Two beliefs at once", "55 combinations, 9 programs"], ["#lab", "Run code in two heads", "Pip's and Python's, side by side"]]],
    ["Teach", [["#finder", "Find a student's mistake", "From one wrong answer"], ["#xray", "X-ray a question", "What could still slip through?"], ["#scan", "Scan a class", "Everyone's answers at once"], ["#quiz", "Print a quiz", "With a key that says why"], ["#make", "Make your own case", "It travels in a link"]]],
    ["Keep track", [check, ["#notebook", "Stickers and rules", count ? `${count} of ${data.cases.length} earned` : "Earn one per case"], ["#results", "What's in your head", "Before, after and later"], ["#mystery", "The suspect line-up", "Who have you caught?"]]]];
}

desk = makeDesk({ ask, esc, $, app, draw, band, world, data, editor, plural, sound });
rooms = makeRooms({ ask, esc, $, app, draw, band, world, data, plural, sound, colorOf, belief, walker, saved: () => saved, classroom: desk.classroom });
line = hang(document.querySelector(".top"), { features, sound });
watchPointer();
window.addEventListener("hashchange", () => wipe(() => { route(); app.focus({ preventScroll: true }); }));
route();
try {
  const { loadPyodide } = await import(PYODIDE + "pyodide.mjs");
  const [runtime, ...sources] = await Promise.all([loadPyodide({ indexURL: PYODIDE }),
    ...FILES.map((f) => fetch(`engine/${f}${new URL(import.meta.url).search}`).then((r) => { if (!r.ok) throw new Error(f); return r.text(); }))]);
  runtime.FS.mkdir("engine");
  FILES.forEach((f, i) => runtime.FS.writeFile(`engine/${f}`, sources[i]));
  py = runtime.runPython("import sys; sys.path.insert(0, '.')\nfrom engine.game import call\ncall");
  document.documentElement.dataset.ready = "yes";
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => { /* works online only */ });
} catch (err) {
  console.error(err);
  failed = true;
}
if ($(".loading")) route();
