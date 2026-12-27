// What fills the other tabs: the line-up, the number lock, the desk, the class, the two heads, the flip pad and the floor.
import { body } from "./art.js";
import { calm, crumble, rubOut, scrolled, slab } from "./stage.js";
import { PROPS } from "./props.js";
import { IDEAS } from "./toy.js";

const mix = (a, b, t) => a + (b - a) * t;
const part = (p, from, to) => { const t = Math.max(0, Math.min(1, (p - from) / (to - from))); return t * t * (3 - 2 * t); };
// How far a section has travelled up the screen: 0 as it enters at the bottom, 1 as it leaves at the top.
function through(el, tell) {
  const look = () => {
    if (!el.isConnected) { removeEventListener("scroll", look); removeEventListener("resize", look); return; }
    const r = el.getBoundingClientRect();
    tell(Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height))));
  };
  addEventListener("scroll", look, { passive: true });
  addEventListener("resize", look);
  look();
}

// ---- the desk --------------------------------------------------------
const TOOLS = [["finder", "Find a mistake", "One student, one wrong answer. See which belief led there."], ["xray", "X-ray a question", "See which wrong ideas could still get it right."],
  ["scan", "Scan a class", "Paste everyone's answers and see who shares an idea."], ["quiz", "Print a quiz", "Ten questions on paper. Every wrong option names a belief."], ["make", "Make a case", "Build your own wrong Pip and send it as a link."]];
export const rail = (now) => `<nav class="tools" aria-label="Teacher tools"><a class="to-desk" href="#teachers">The desk</a>${TOOLS.map(([h, t]) => `<a href="#${h}" ${h === now ? 'aria-current="page"' : ""}>${PROPS[h]}<span>${t}</span></a>`).join("")}</nav>`;
// A tool's page opens with the tool itself, large, beside the title.
export const toolTop = (now, top) => `<div class="case-top tool-top">${top}<div class="page set" aria-hidden="true">${PROPS[now]}</div></div>`;

export function makeRooms({ ask, esc, $, app, draw, band, world, data, plural, sound, saved, colorOf, belief, walker, classroom, editor }) {
  const caught = () => {
    const found = new Map(), add = (id) => found.set(id, (found.get(id) || 0) + 1);
    Object.keys(saved().solved).forEach((i) => add(ask("belief_of", Number(i))));
    Object.entries(saved().mystery).forEach(([n, m]) => { if (m.won) [ask("belief_of", n)].flat().forEach(add); });
    return found;
  };

  // ---- mystery: the lock ---------------------------------------------
  const lockHtml = (code) => `<section class="vault"><div class="page"><div class="stack"><h2 class="big">Got a number?</h2><p class="lead">Every number is one Pip, and it's the same Pip for everyone. Dial a friend's number, or make one up and dare them.</p>
      <div class="row"><button class="primary" id="unlock">Open the lock</button><button id="unlock-two">Open with two beliefs</button></div><p class="soft">Drag a wheel, or use the arrow keys.</p></div>
      <div class="lock"><svg viewBox="0 0 300 150" aria-hidden="true"><path class="shackle" d="M70 150V84a80 74 0 0 1 160 0v66" fill="none" stroke="#c9ccd8" stroke-width="34"/></svg>
      <div class="drums">${[...String(code)].map((d, i) => `<div class="drum" role="spinbutton" tabindex="0" aria-label="Digit ${i + 1}" aria-valuemin="${i ? 0 : 1}" aria-valuemax="9" aria-valuenow="${d}"><div></div></div>`).join("")}</div></div></div></section>`;
  function lock() {
    const box = $(".lock"), drums = [...box.querySelectorAll(".drum")];
    const values = drums.map((d) => Number(d.getAttribute("aria-valuenow")));
    drums.forEach((d, i) => {
      const low = i ? 0 : 1, count = 10 - low, reel = d.firstElementChild;
      let turn = values[i] - low, last = values[i], from = null, spin;
      reel.innerHTML = Array.from({ length: count }, (_, k) => `<b>${k + low}</b>`).join("");
      const show = () => {
        [...reel.children].forEach((b, k) => {
          let off = (((k - turn) % count) + count) % count; if (off > count / 2) off -= count;
          b.style.transform = `translateY(${off * 74}%) rotateX(${off * -38}deg) scaleY(${Math.max(.2, 1 - Math.abs(off) * .28)})`;
          b.style.opacity = Math.abs(off) > 1.7 ? 0 : 1;
        });
        const now = low + (((Math.round(turn) % count) + count) % count);
        if (now !== last) { last = values[i] = now; d.setAttribute("aria-valuenow", now); sound("tap"); }
      };
      const settle = (to) => {
        cancelAnimationFrame(spin);
        if (calm()) { turn = to; show(); return; }
        const go = () => { turn += (to - turn) * .24; if (Math.abs(to - turn) < .01) turn = to; show(); if (turn !== to && d.isConnected) spin = requestAnimationFrame(go); };
        go();
      };
      let start = 0;
      d.onpointerdown = (e) => { from = e.clientY; start = turn; d.setPointerCapture(e.pointerId); cancelAnimationFrame(spin); };
      d.onpointermove = (e) => { if (from === null) return; turn = start - (e.clientY - from) / (d.clientHeight * .3); show(); };
      d.onpointerup = d.onpointercancel = () => { if (from === null) return; from = null; settle(Math.round(turn)); };
      d.onkeydown = (e) => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); settle(Math.round(turn) + by); } else if (/^\d$/.test(e.key) && Number(e.key) >= low) { settle(Number(e.key) - low); drums[i + 1]?.focus(); } };
      show();
    });
    const open = (kind) => { sound("proven"); const go = () => { location.hash = `#${kind}-${values.join("")}`; }; if (calm()) { go(); return; } box.classList.add("open"); setTimeout(go, 520); };
    $("#unlock").onclick = () => open("mystery");
    $("#unlock-two").onclick = () => open("double");
  }

  // ---- mystery: the line-up ------------------------------------------
  function lineupHtml() {
    const found = caught();
    return `<section class="parade"><div class="page"><h2 class="big">${found.size ? `${found.size} of ${data.beliefs.length} suspects caught` : "Ten suspects. None caught."}</h2>
      <ol class="suspects">${data.beliefs.map((b, i) => { const n = found.get(b.id); return `<li><button data-suspect="${b.id}" class="${n ? "known" : ""}" style="--c:${colorOf(b.id)}" aria-label="${n ? `Suspect ${i + 1}, caught: ${esc(b.text)}` : `Suspect ${i + 1}, still out there`}">${body(n ? "puzzled" : "open")}<b>${n ? String(i + 1).padStart(2, "0") : "?"}</b></button></li>`; }).join("")}</ol>
      <div class="statement" role="status"><p class="hand">Tap a suspect.</p></div></div></section>`;
  }
  const LINES = ["You've got nothing on me.", "Wasn't me.", "I want a snake.", "Keep looking.", "Ask me in a program."];
  function lineup() {
    const found = caught();
    app.querySelectorAll("[data-suspect]").forEach((b, i) => {
      b.onclick = () => {
        const id = b.dataset.suspect, n = found.get(id);
        sound(n ? "proven" : "tap");
        app.querySelector(".suspects .out")?.classList.remove("out");
        b.classList.add("out");
        $(".statement").innerHTML = n ? `<p class="struck hand">${esc(belief(id).text)}</p><p class="hand">${esc(belief(id).rule)}</p><p>Caught ${n === 1 ? "once" : `${n} times`}. <a href="#lab-${id}">Look inside this one's head</a></p>`
          : `<p class="hand">&ldquo;${LINES[i % LINES.length]}&rdquo;</p><p>Still out there. Solve cases and mysteries to put a face to this one.</p>`;
      };
    });
    const parade = $(".parade"), list = $(".suspects");
    if (!calm()) through(parade, (p) => [...list.children].forEach((li, i) => { const t = part(p, .08 + i * .018, .3 + i * .018); li.style.transform = t === 1 ? "" : `translateX(${(1 - t) * 55}vw) rotate(${Math.sin(t * 26) * 7 * (1 - t)}deg)`; }));
  }

  // ---- mystery: one Pip becomes two ----------------------------------
  const twiceHtml = (programs) => `<section class="twice"><div class="stay"><div class="pair" aria-hidden="true"><div>${body("open")}<i class="ball" style="background:#8fe3ff">?</i></div><div>${body("sure")}<i class="ball" style="background:#ffa02e">?</i></div></div>
      <div class="page"><h2 class="big">Double trouble</h2><p class="lead">Two wrong beliefs in the same head. That's 55 combinations, and you have ${programs} programs. Solve a few cases first.</p><a class="button primary" href="#double-${1000 + Math.floor(Math.random() * 9000)}">Take on two at once</a></div></div></section>`;
  function twice() {
    const [a, b] = $(".pair").children;
    const set = (t) => { const d = Math.min(150, $(".pair").clientWidth * .24) * t; a.style.transform = `translateX(${-d}px) rotate(${-9 * t}deg)`; b.style.transform = `translateX(${d}px) rotate(${9 * t}deg)`; $(".pair").style.setProperty("--two", t); };
    if (calm()) set(1); else through($(".twice"), (p) => set(part(p, .3, .56)));
  }

  // ---- teachers: the desk and the class ------------------------------
  function teachers() {
    world("lime");
    const { answers, code } = classroom, r = ask("scan_class", code, answers);
    const group = new Map([...r.right.map((s) => [s.name, 0]), ...r.groups[0].students.map((s) => [s.name, 1]), ...r.unknown.map((s) => [s.name, 2])]), many = r.groups[0].students.length, wrong = answers.length - r.right.length, id = r.groups[0].beliefs[0];
    draw(`<section class="desk-room"><div class="page"><h1>A wrong answer is a clue.</h1><p class="lead">Five things on this desk tell you what a student was thinking. Pick one up.</p></div>
      <ul class="desk">${TOOLS.map(([h, t, about]) => `<li><a href="#${h}">${PROPS[h]}<b>${t}</b><span>${about}</span></a></li>`).join("")}</ul></section>
      <section class="class-sort"><div class="stay"><div class="page"><h2 class="big" role="status"></h2><pre class="code">${esc(code)}</pre></div>
        <div class="floor-plan" aria-hidden="true">${answers.map(([name, a], i) => `<div class="kid g${group.get(name)}"><q>${esc(a)}</q>${body(group.get(name) ? "sure" : "learned")}<small>${esc(name)}</small></div>`).join("")}
          ${["Right", esc(belief(id).text), "Other"].map((t, g) => `<p class="group g${g}">${t}</p>`).join("")}</div>
        <p class="after"><a class="button primary" href="#scan">Scan your own class</a></p></div></section>`);
    const BEATS = ["You ask one question.", `${answers.length} answers come back. ${wrong} are wrong.`, `That looks like ${wrong} problems.`, `${many} of them are the same idea.`];
    const root = $(".class-sort"), plan = $(".floor-plan"), kids = [...plan.querySelectorAll(".kid")], labels = [...plan.querySelectorAll(".group")], seat = [0, 0, 0];
    const spots = kids.map((k, i) => { const g = group.get(answers[i][0]); return { g, n: seat[g]++ }; });
    let beat = -1;
    const at = (p) => {
      const w = plan.clientWidth, h = plan.clientHeight, small = w < 700, across = small ? 4 : 8, size = Math.min(w / (small ? 5.3 : 8.4), h / (small ? 5.1 : 2.8), 135), wide = small ? [2, 2, 1] : [3, 4, 2], middles = small ? [.19, .585, .9] : [.165, .535, .87];
      plan.style.setProperty("--kid", `${size}px`);
      const b = p < .16 ? 0 : p < .42 ? 1 : p < .55 ? 2 : 3;
      if (b !== beat) { beat = b; $("h2", root).textContent = BEATS[b]; root.dataset.beat = b; }
      kids.forEach((k, i) => {
        const { g, n } = spots[i], t = part(p, .52 + (i % 5) * .02, .74 + (i % 5) * .02), row = Math.floor(i / across), rows = Math.ceil(kids.length / across);
        const x0 = (w - across * size) / 2 + (i % across) * size, y0 = h - (rows - row) * size * 1.14;
        const x1 = middles[g] * w - wide[g] * size / 2 + (n % wide[g]) * size, y1 = h - (Math.floor(n / wide[g]) + 1) * size * 1.14;
        k.style.transform = `translate(${mix(x0, x1, t).toFixed(1)}px, ${(mix(y0, y1, t) - Math.sin(t * Math.PI) * size * .7).toFixed(1)}px) rotate(${(Math.sin(t * Math.PI * 3) * 9).toFixed(1)}deg)`;
        k.classList.toggle("spoke", p > .16 + i * .012);
        k.classList.toggle("sorted", t > .9);
      });
      labels.forEach((l, g) => { const rows = Math.ceil(seat[g] / wide[g]); l.style.left = `${middles[g] * 100}%`; l.style.bottom = `${rows * size * 1.14 + 8}px`; l.style.maxWidth = `${Math.max(wide[g], 1.5) * size}px`; l.classList.toggle("on", p > .8); });
      root.classList.toggle("done", p > .84);
    };
    if (calm()) { root.classList.add("still"); at(1); new ResizeObserver((_, o) => { if (!plan.isConnected) o.disconnect(); else at(1); }).observe(plan); } else scrolled(root, at);
  }

  // ---- two heads, any program ----------------------------------------
  function lab(first) {
    let now = belief(first) ? first : "copy_assign", held = null;
    world("night");
    const idea = (id) => IDEAS.find((x) => x[0] === id);
    draw(`<section class="lab"><div class="page"><div class="lab-top"><div><h1>Put an idea in Pip's head.</h1><p class="lead">Drop one in, write any program, and run it in Pip's head and in real Python at the same time.</p>
        <ul class="shelf">${data.beliefs.map((b) => `<li><button class="pill-ball" data-put="${b.id}" style="--c:${colorOf(b.id)}" aria-label="${esc(b.text)}"><code>${esc(idea(b.id)[1])}</code><span>${idea(b.id)[2]}</span></button></li>`).join("")}</ul></div>
        <div class="open-head"><p class="says" role="status"></p><div class="skull"><svg viewBox="0 0 320 372" aria-hidden="true" fill="none" stroke="#120c3a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><g class="lid"><path d="M34 60q2-42 38-44l178-8q34 0 35 44z" fill="#ff8fb3"/></g>
          <path class="arm" d="M30 300Q2 296 8 256"/><path class="arm wave" d="M290 300q30 2 24-46"/><path d="M33 60l252-8v200H30z" fill="#ff8fb3"/><path d="M54 62l212-6v92q0 14-14 14H68q-14 0-14-14z" fill="#120c3a"/><path class="sleeve" d="M24 250h272v78q0 30-30 30H54q-30 0-30-30z"/><path d="M28 276h264" stroke="#fff"/><g transform="translate(40 98) scale(2)" stroke-width="3.6"><path d="M38 50q7-7 14 0M68 50q7-7 14 0"/><path d="M48 66q12 11 24 0"/></g></svg><i class="inside"></i></div></div></div>
      <form id="lab"><label for="lc">Your program</label><textarea id="lc" class="editor" rows="7" spellcheck="false" autocapitalize="off"></textarea><p class="no" role="alert"></p><button class="primary">Run it in both heads</button></form>
      <div id="both" aria-live="polite"></div></div></section>`);
    const head = $(".open-head"), inside = $(".inside"), balls = [...app.querySelectorAll("[data-put]")];
    let own = false;
    editor($("#lc"));
    const run = () => {
      const code = $("#lc").value, r = ask("walk", code, now);
      $("[role=alert]").textContent = r.ok ? "" : r.message;
      if (!r.ok) { $("#both").innerHTML = ""; return; }
      const a = r.pip[r.pip.length - 1].out, b = r.real[r.real.length - 1].out;
      $("#both").innerHTML = `<h2 class="big">${a === b ? "They agree, so this one hides it." : "They part ways."}</h2><div class="printouts"><div><p>Pip prints</p><pre class="hand">${esc(a || "(prints nothing)")}</pre></div><div><p>Python prints</p><pre class="hand">${esc(b || "(prints nothing)")}</pre></div></div><div id="lab-walk"></div>`;
      walker($("#lab-walk"), code, now, a !== b);
      sound(a === b ? "tap" : "proven");
    };
    const put = (id, quiet = false) => {
      now = id;
      const [, code, wrong] = idea(id);
      balls.forEach((b) => b.setAttribute("aria-pressed", b.dataset.put === id));
      inside.style.background = colorOf(id);
      inside.innerHTML = `<code>${esc(code)}</code><span>${wrong}</span>`;
      $(".says", head).textContent = `${belief(id).text}. Obviously.`;
      if (!own) $("#lc").value = belief(id).next;
      if (!quiet) { sound("ask"); if (!calm()) { inside.animate([{ transform: "translateY(-190px) scale(1.2)" }, { transform: "translateY(8px)", offset: .5, easing: "ease-out" }, { transform: "translateY(-16px)", offset: .7, easing: "ease-in" }, { transform: "none" }], { duration: 620, easing: "ease-in" }); $(".lid", head).animate([{ transform: "none" }, { transform: "rotate(-24deg) translateY(-30px)", offset: .3 }, { transform: "rotate(-24deg) translateY(-30px)", offset: .55 }, { transform: "none" }], { duration: 760 }); } }
      if ($("#both").innerHTML || !quiet) run();
    };
    $("#lc").oninput = () => { own = true; };
    balls.forEach((b) => {
      let at = null, moved = false;
      b.onpointerdown = (e) => { at = [e.clientX, e.clientY]; moved = false; held = b; b.setPointerCapture(e.pointerId); };
      b.onpointermove = (e) => {
        if (held !== b) return;
        const dx = e.clientX - at[0], dy = e.clientY - at[1];
        if (Math.hypot(dx, dy) > 6) moved = true;
        if (moved) { b.classList.add("held"); b.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * .06}deg)`; const h = head.getBoundingClientRect(); head.classList.toggle("ready", e.clientX > h.left && e.clientX < h.right && e.clientY > h.top && e.clientY < h.bottom); }
      };
      const drop = (e) => { if (held !== b) return; held = null; b.classList.remove("held"); b.style.transform = ""; const over = head.classList.contains("ready"); head.classList.remove("ready"); if (moved && over && e.type === "pointerup") put(b.dataset.put); };
      b.onpointerup = drop; b.onpointercancel = drop;
      b.onclick = () => { if (!moved) put(b.dataset.put); moved = false; };
    });
    $("#lab").onsubmit = (e) => { e.preventDefault(); run(); };
    put(now, true);
    run();
  }

  // ---- notebook: a pad whose pages flip over the rings ---------------
  const padHtml = (pages) => `<div class="pad"><div class="rings" aria-hidden="true">${"<i></i>".repeat(14)}</div><nav class="dividers" aria-label="Notebook pages">${pages.map(([name], i) => `<button data-leaf="${i}">${name}</button>`).join("")}</nav>
      <div class="leaves">${pages.map(([name, html]) => `<section class="leaf" aria-label="${name}">${html}</section>`).join("")}</div></div>`;
  function pad(first, arrive = []) {
    const leaves = [...app.querySelectorAll(".leaf")], tabs = [...app.querySelectorAll("[data-leaf]")], box = $(".leaves");
    let now = -1;
    const show = (i) => {
      if (i === now || !leaves[i]) return;
      const old = leaves[now], next = leaves[i], ahead = i > now;
      now = i;
      tabs.forEach((t, k) => (k === i ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
      leaves.forEach((l) => { l.hidden = l !== next && l !== old; l.getAnimations().forEach((a) => a.cancel()); l.classList.remove("over"); });
      arrive[i]?.(next);
      if (!old) return;
      if (calm()) { old.hidden = true; return; }
      sound("rub");
      // Forward: the old page lifts over the rings. Back: the new one comes down over the old.
      const sheet = ahead ? old : next;
      sheet.classList.add("over");
      box.style.minHeight = `${next.offsetHeight}px`;
      const frames = [{ transform: "perspective(1800px) rotateX(0)" }, { transform: "perspective(1800px) rotateX(70deg)", opacity: 1, offset: .7 }, { transform: "perspective(1800px) rotateX(96deg)", opacity: 0 }];
      sheet.animate(frames, { duration: 560, easing: "ease-in", direction: ahead ? "normal" : "reverse" }).onfinish = () => { sheet.classList.remove("over"); if (now === i) { leaves.forEach((l) => { l.hidden = l !== next; }); box.style.minHeight = ""; } };
    };
    tabs.forEach((t, i) => { t.onclick = () => { show(i); const y = $(".pad").getBoundingClientRect().top; if (y < 0) scrollTo({ top: scrollY + y - 90, behavior: "auto" }); }; });
    let from = null;
    box.onpointerdown = (e) => { from = e.pointerType === "mouse" || e.target.closest("button, input, .scroll") ? null : [e.clientX, e.clientY]; };
    box.onpointerup = (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && !String(getSelection())) show(now + (dx < 0 ? 1 : -1)); };
    show(first);
    return show;
  }

  // Your own head at each check. A wrong answer is an idea still in there; a right one has fallen out.
  const IN = [[98, 78], [146, 64], [194, 80], [74, 122], [122, 114], [170, 114], [218, 126], [98, 162], [146, 164], [194, 168]];
  const headHtml = (when, title, marks) => `<figure class="mind-of ${marks ? "" : "blank"}"><figcaption><strong>${title}</strong>${marks ? `${marks.filter((m) => m.correct).length} of ${marks.length} right` : when === "later" ? "A week on" : "Not taken yet"}</figcaption><div class="cranium"><svg viewBox="0 0 300 400" aria-hidden="true"><path d="M146 14C60 14 24 76 26 142C28 200 60 214 62 252L58 334H204L208 288Q250 292 254 264L255 236L264 224L257 210L288 198Q270 160 264 126C258 56 220 14 146 14Z"/><path class="ground" d="M0 390H300"/></svg>
      ${marks ? marks.map((m, i) => { const [x, y] = m.correct ? [18 + i * 29.3, 372] : IN[i]; return `<button data-when="${when}" data-q="${i}" class="${m.correct ? "gone" : ""} ${!m.correct && m.sure ? "certain" : ""}" style="--c:${colorOf(ask("belief_of", i))};left:${x / 3}%;top:${y / 4}%" aria-label="${esc(data.cases[i].title)}: ${m.correct ? "right" : "wrong"}">${m.correct ? "" : "!"}</button>`; }).join("") : ""}</div></figure>`;
  const headsHtml = () => { const s = saved(); return `<div class="minds-of">${headHtml("pre", "Before", s.pre)}${headHtml("post", "After", s.post)}${headHtml("later", s.later && s.laterDays ? `${plural(s.laterDays, "day")} later` : "Later", s.later)}</div><div class="about-idea" role="status"><p class="hand">${s.pre || s.post ? "Tap an idea to see what it was." : "Take the short check, and the ideas in your head show up here."}</p></div>`; };
  function heads(leaf) {
    const s = saved();
    leaf.querySelectorAll("[data-q]").forEach((b, k) => {
      const i = Number(b.dataset.q), m = s[b.dataset.when][i], id = ask("belief_of", i);
      b.onclick = () => {
        sound("tap");
        leaf.querySelector(".cranium .on")?.classList.remove("on"); b.classList.add("on");
        $(".about-idea").innerHTML = `<div><pre class="code">${esc(data.check[b.dataset.when][i])}</pre></div><div class="stack"><p class="hand">${m.correct ? "You got this right, so the wrong idea fell out." : m.matches ? "You answered exactly as Pip would." : "You got this wrong, but not in Pip's way."}${!m.correct && m.sure ? " And you were sure." : ""}</p><p>${esc(belief(id).rule)}</p><a href="#lab-${id}">See it run in both heads</a></div>`;
      };
      if (m.correct && !calm()) { const h = b.offsetParent.clientHeight, w = b.offsetParent.clientWidth, [x, y] = IN[i], dx = (x / 300 - parseFloat(b.style.left) / 100) * w, dy = (y / 400 - parseFloat(b.style.top) / 100) * h; b.animate([{ transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(1.8)` }, { transform: `translate(-50%, -50%) translate(${dx * .5}px, ${dy * .92}px) scale(1.3)`, offset: .4, easing: "ease-in" }, { transform: "translate(-50%, -50%) translateY(-34px)", offset: .7, easing: "ease-in" }, { transform: "translate(-50%, -50%)" }], { duration: 900, delay: 260 + (k % 10) * 90, fill: "backwards" }); }
    });
  }

  // ---- the floor: one last wrong idea on every page ------------------
  let turn = Math.floor(Date.now() / 864e5), gone = 0;
  function floor(root, pull) {
    const b = data.beliefs[turn % data.beliefs.length];
    root.innerHTML = `<div class="page"><h2>One more before you go. True or not?</h2><div class="rub last-rub"><div class="truth"><p class="hand">${esc(b.rule)}</p></div></div>
      <div class="row"><button class="quiet" id="floor-rub">Rub it out for me</button><button id="floor-next" hidden>Another one</button></div>
      <div class="ground-line"><p>No account, no AI model, nothing sent anywhere. After the first visit it works without internet.</p><button id="floor-pull">See everything you can do</button></div></div><i class="sticks" aria-hidden="true"></i><div class="peek" aria-hidden="true">${body("sure")}</div>`;
    const go = (s) => root.querySelector(s), paint = slab(b.text, { font: "Bagel Fat One", size: .5, lines: true, color: "#ff8fb3" });
    const { auto } = rubOut(go(".last-rub"), paint, { sound: () => false, done: () => {
      gone++; sound("proven");
      go("#floor-rub").hidden = true; go("#floor-next").hidden = false;
      go("h2").textContent = gone === 1 ? "Not true. Pip had that one for years." : `${gone} rubbed out down here.`;
      go(".peek").innerHTML = body("learned"); root.classList.add("up");
    } });
    go("#floor-rub").onclick = auto;
    go("#floor-next").onclick = () => { turn++; root.classList.remove("up"); floor(root, pull); root.querySelector("#floor-rub").focus({ preventScroll: true }); };
    go("#floor-pull").onclick = pull;
  }

  return { teachers, lab, lockHtml, lock, lineupHtml, lineup, twiceHtml, twice, padHtml, pad, headsHtml, heads, floor };
}
