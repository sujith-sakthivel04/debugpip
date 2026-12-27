// The teacher's desk: find one mistake, X-ray a question, scan a class, make a case.
import { body, pip } from "./art.js";
import { rail, toolTop } from "./rooms.js";

export const COLORS = ["#dcff3c", "#8fe3ff", "#ffa02e", "#b79bff", "#5ff0b0", "#ff8fb3", "#ffe45c", "#7fa8ff", "#ffd9e6", "#ff6f59"];

// Cases people make travel in the link itself, so nothing is stored anywhere.
export const pack = (parts) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(parts)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function unpack(text, beliefs) {
  try {
    const [b, title, intro, starter] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    if (!Number.isInteger(b) || b < 0 || b >= beliefs || ![title, intro, starter].every((x) => typeof x === "string")) return null;
    return { b, title: title.slice(0, 80) || "Pip needs you", intro: intro.slice(0, 400), starter: starter.slice(0, 1500) };
  } catch { return null; }
}
export const caseLink = (parts) => `${location.origin}${location.pathname}#made-${pack(parts)}`;
export async function copy(text, status, thanks) {
  try { await navigator.clipboard.writeText(text); status.textContent = thanks; } catch { status.textContent = `Copy this: ${text}`; }
}

export function makeDesk({ ask, esc, $, app, draw, band, world, data, editor, plural, sound }) {
  const belief = (id) => data.beliefs.find((b) => b.id === id);
  const color = (id) => COLORS[data.beliefs.findIndex((b) => b.id === id)];
  const ball = (id, text = "?") => `<i class="ball" style="background:${color(id)}" aria-hidden="true">${text}</i>`;

  // ---- which beliefs would still get this right? ----------------------
  const WEAK = 'home = ["milk"]\nhome.append("rice")\nprint(home)';
  const split = (text) => text.split(/^\s*-{3,}\s*$/m).map((q) => q.replace(/^\n+|\s+$/g, "")).filter((q) => q.trim());
  function xray(ready = false) {
    world("lime");
    draw(`${toolTop(ready ? "quiz" : "xray", ready ? band("A quiz that knows why.", "Ten questions, ready to print. Every wrong option is what one wrong belief would answer.", rail("quiz")) : band("A right answer can hide a wrong idea.", "Paste a question from your next quiz. See which wrong beliefs would still get full marks.", rail("xray")))}
      <div class="page bench"><form id="xray" class="stack">
        <div class="chips" role="group" aria-label="Load an example"><button type="button" data-sample="weak">A weak question</button><button type="button" data-sample="ours">A ready-made quiz</button></div>
        <div><label for="xc">Your question, as a program</label><textarea id="xc" class="editor" rows="11" spellcheck="false" autocapitalize="off">${esc(WEAK)}</textarea><p class="field-note soft">Testing a whole quiz? Put a line with --- between questions.</p></div>
        <p class="no" role="alert"></p><button class="primary">X-ray it</button></form>
        <div id="rays" aria-live="polite">${pip("open", "Go on. I bet I'd pass.")}</div></div>`);
    app.querySelectorAll("[data-sample]").forEach((b) => { b.onclick = () => { $("#xc").value = b.dataset.sample === "weak" ? WEAK : data.check.pre.join("\n---\n"); $("#xray").requestSubmit(); }; });
    $("#xray").onsubmit = (e) => {
      e.preventDefault();
      const questions = split($("#xc").value);
      const r = questions.length ? ask("xray", questions.slice(0, 40)) : { ok: false, message: "Paste a program first." };
      $("[role=alert]").textContent = r.ok ? "" : `${questions.length > 1 ? `Question ${r.question}: ` : ""}${r.message}`;
      if (!r.ok) return;
      sound(r.missed.length ? "wrong" : "solved");
      const n = r.missed.length, all = data.beliefs.length;
      const given = (id) => { const i = r.questions.findIndex((q) => id in q.wrong), a = r.questions[i].wrong[id] || "(prints nothing)"; return `${r.questions.length > 1 ? `Question ${i + 1}: ` : ""}they'd answer <code>${esc(a.length > 60 ? `${a.slice(0, 57)}...` : a).replace(/\n/g, " | ")}</code>${r.named.includes(id) ? "" : ", but so would someone with another belief"}`; };
      sweep($("#xc"));
      $("#rays").innerHTML = `<div class="stack"><p class="verdict"><strong>${n}</strong><span>${n ? `of ${all} wrong beliefs still get ${questions.length > 1 ? "every answer" : "the answer"} right.` : `wrong beliefs slip through. This catches all ${all}.`}</span></p>${gate(r)}
        ${n ? `<h2>Slip through</h2><ul class="rays">${r.missed.map((id) => `<li>${ball(id)}<span>${esc(belief(id).text)}</span><button type="button" data-add="${id}" aria-label="Add a question that catches: ${esc(belief(id).text)}">Catch it</button></li>`).join("")}</ul>` : ""}
        ${r.caught.length ? `<h2>Caught</h2><ul class="rays">${r.caught.map((id) => `<li class="caught">${ball(id, "!")}<span>${esc(belief(id).text)}<small>${given(id)}</small></span></li>`).join("")}</ul>
        <div class="row"><button type="button" id="paper">Print it as a quiz</button><button type="button" id="quiz">Copy as multiple choice</button></div><p id="quiz-news" role="status"></p>` : ""}</div>`;
      roll($(".gate"));
      app.querySelectorAll("[data-add]").forEach((b) => { b.onclick = () => { $("#xc").value = `${$("#xc").value.trimEnd()}\n---\n${belief(b.dataset.add).next}`; $("#xray").requestSubmit(); }; });
      if ($("#paper")) $("#paper").onclick = () => printQuiz(r.questions);
      if ($("#quiz")) $("#quiz").onclick = () => copy(multipleChoice(r.questions), $("#quiz-news"), "Copied, with an answer key that names the belief behind each wrong option.");
      if (innerWidth <= 860 && !ready) $("#rays").scrollIntoView({ block: "start" });
    };
    if (ready) { $("#xc").value = data.check.pre.join("\n---\n"); $("#xray").requestSubmit(); $("#rays .stack").prepend($("#paper").parentElement, $("#quiz-news")); $("#paper").classList.add("primary"); }
  }
  // The question is a wall. Ideas it can catch bounce off; the rest roll through to full marks.
  const gate = (r) => `<div class="gate" aria-hidden="true"><i class="wall">?</i><b>Caught</b><b>Full marks</b>${[...r.caught.map((id, k) => [id, k, true]), ...r.missed.map((id, k) => [id, k, false])].map(([id, k, hit]) => `<i class="ball ${hit ? "hit" : ""}" style="background:${color(id)};left:${hit ? 1 + (k % 4) * 10 : 56 + (k % 4) * 10.6}%;bottom:${46 + Math.floor(k / 4) * 44}px">${hit ? "!" : "?"}</i>`).join("")}</div>`;
  function roll(box) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = box.clientWidth, wall = w * .46;
    box.querySelectorAll(".ball").forEach((b, k) => {
      const from = -b.offsetLeft - 70, hit = b.classList.contains("hit"), drop = parseFloat(b.style.bottom) - 46, options = { duration: hit ? 1500 : 1300, delay: k * 90, fill: "backwards", easing: "linear" };
      b.animate(hit ? [{ transform: `translate(${from}px, ${drop}px) rotate(-500deg)` }, { transform: `translate(${wall - 46 - b.offsetLeft}px, ${drop}px) rotate(0)`, offset: .45, easing: "ease-out" }, { transform: `translate(${(wall - b.offsetLeft) * .3}px, -46px) rotate(-120deg)`, offset: .72, easing: "ease-in" }, { transform: "none" }]
        : [{ transform: `translate(${from}px, ${drop}px) rotate(-700deg)` }, { transform: `translate(0, ${drop}px) rotate(0)`, offset: .82, easing: "ease-out" }, { transform: "none" }], options);
    });
    box.querySelector(".wall").animate([{ transform: "none" }, { transform: "translateX(5px) rotate(2deg)" }, { transform: "none" }], { duration: 130, delay: 620, iterations: 7 });
  }
  function sweep(box) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const beam = document.createElement("i");
    beam.className = "beam";
    beam.style.cssText = `left:${box.offsetLeft}px;top:${box.offsetTop}px;width:${box.offsetWidth}px;height:${box.offsetHeight}px`;
    box.offsetParent.append(beam);
    beam.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)", offset: .5 }, { clipPath: "inset(100% 0 0 0)" }], { duration: 850, easing: "ease-in-out" }).onfinish = () => beam.remove();
  }

  // Every wrong option is what a real belief would print, so a wrong choice says why.
  const LETTERS = "ABCDEFGHIJKL";
  const quiz = (questions) => questions.filter((q) => Object.keys(q.wrong).length).map((q) => {
    const options = new Map([[q.real, []]]);
    for (const [id, out] of Object.entries(q.wrong)) options.set(out, [...(options.get(out) || []), belief(id).text]);
    return { code: q.code, options: [...options].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([out, why]) => ({ out: out || "(prints nothing)", why: why.length ? `believes: ${why.join(" OR ")}` : "correct" })) };
  });
  function multipleChoice(questions) {
    const items = quiz(questions);
    return `${items.map((q, i) => `${i + 1}. What does this print?\n\n${q.code}\n\n${q.options.map((o, k) => `${LETTERS[k]}) ${o.out.replace(/\n/g, "\n   ")}`).join("\n")}\n${LETTERS[q.options.length]}) Something else: ______`).join("\n\n\n")}
\n\nANSWER KEY\n${items.map((q, i) => `${i + 1}. ${q.options.map((o, k) => `${LETTERS[k]}: ${o.why}`).join("; ")}`).join("\n")}`;
  }
  // On paper, for classrooms without a computer each.
  function printQuiz(questions) {
    const items = quiz(questions), sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.innerHTML = `<header><h1>What does it print?</h1><p>Name <i></i></p></header><p>Circle one answer. Then tick the box if you're sure.</p>
      <ol>${items.map((q) => `<li><pre>${esc(q.code)}</pre><ul>${q.options.map((o, k) => `<li><b>${LETTERS[k]}</b><code>${esc(o.out)}</code></li>`).join("")}<li class="other"><b>${LETTERS[q.options.length]}</b><span>Something else:<i></i></span></li></ul><p class="tick"><i></i>I'm sure</p></li>`).join("")}</ol>
      <section><h1>For the teacher</h1><p>Each wrong option is what one belief would print. A wrong answer that a student was sure about is the one to talk through first.</p>
      <ol>${items.map((q) => `<li>${q.options.map((o, k) => `<p><b>${LETTERS[k]}</b> ${esc(o.why)}</p>`).join("")}</li>`).join("")}</ol></section>`;
    document.querySelector(".sheet")?.remove();
    document.body.append(sheet);
    print();
  }

  // ---- a whole class at once -------------------------------------------
  const CLASS = ["Asha: [1, 2, 3]", "Ben: [1, 2]", "Chen: [1, 2]", "Divya: [1, 2, 3]", "Esra: [1, 2]", "Farid: [1, 2, 3]", "Gita: [1,2]", "Hugo: [3]", "Isha: [1, 2, 3]", "Jun: [1, 2]", "Kavi: [1, 2]", "Lena: [1, 2, 3]", "Mira: Error", "Noor: [1, 2]", "Omar: [1, 2, 3]", "Priya: [1, 2]"];
  const read = (text) => text.split("\n").filter((l) => l.trim()).slice(0, 300).map((l, i) => {
    const m = l.match(/^\s*([^:[\](){}'"]{1,40}):\s*(.*)$/);
    return [m ? m[1].trim() : `Student ${i + 1}`, (m ? m[2] : l).split("|").map((x) => x.trim()).join("\n")];
  });
  function scan() {
    world("lime");
    draw(`${toolTop("scan", band("What is the class really thinking?", "One question, everyone's answers. See which wrong belief to teach against first.", rail("scan")))}
      <form class="page" id="scan"><div class="chips"><button type="button" id="made-up">Load a made-up class</button></div>
        <div class="questions"><div><label for="sc">The question, as a program</label><textarea id="sc" class="editor" rows="9" spellcheck="false" autocapitalize="off"></textarea></div>
        <div><label for="sa">One answer per line</label><textarea id="sa" rows="9" spellcheck="false" autocapitalize="off" placeholder="Asha: [1, 2, 3]"></textarea><p class="field-note soft">Names are optional. If an answer has several lines, put | between them. Nothing leaves this browser.</p></div></div>
        <p class="no" role="alert"></p><button class="primary">Scan the class</button></form><div id="scanned" aria-live="polite"></div>`);
    $("#made-up").onclick = () => { $("#sc").value = data.check.pre[2]; $("#sa").value = CLASS.join("\n"); $("#scan").requestSubmit(); };
    $("#scan").onsubmit = (e) => {
      e.preventDefault();
      const answers = read($("#sa").value);
      const r = answers.length ? ask("scan_class", $("#sc").value, answers) : { ok: false, message: "Paste at least one answer." };
      $("[role=alert]").textContent = r.ok ? "" : r.message;
      if (!r.ok) return;
      const total = r.right.length + r.unknown.length + r.groups.reduce((n, g) => n + g.students.length, 0), top = r.groups[0];
      sound(top ? "proven" : "solved");
      let k = 0;
      const column = (title, who, bg, note = "") => `<li><div class="stack-up">${who.map((w) => `<i class="ball" style="background:${bg};animation-delay:${(k++ * .03).toFixed(2)}s" title="${esc(w.name)}">${esc([...w.name][0].toUpperCase())}</i>`).join("")}</div><strong>${who.length}</strong><h3>${title}</h3><p>${note}${esc(who.map((w) => w.name).join(", "))}</p></li>`;
      $("#scanned").innerHTML = `<div class="page"><h2 class="big">${top ? `${top.students.length} of ${total} share one wrong belief.` : r.right.length === total ? "Everyone got it." : "No shared belief here."}</h2>
        <ul class="columns">${column("Right", r.right, "#ffffff")}${r.groups.map((g) => column(esc(g.beliefs.map((b) => belief(b).text).join(", or ")), g.students, color(g.beliefs[0]))).join("")}${r.unknown.length ? column("No belief explains it", r.unknown, "#c9ccd8") : ""}</ul>
        ${top ? `<div class="next-lesson"><div class="stack"><h2>Teach this first</h2><p class="hand">${esc(belief(top.beliefs[0]).rule)}</p><pre class="fix">${esc(belief(top.beliefs[0]).fix)}</pre></div>
          <div class="stack"><h2>Then ask this</h2><pre class="code">${esc(belief(top.beliefs[0]).next)}</pre><p>Or send those ${top.students.length === 1 ? "a case" : `${top.students.length} students a case`} where Pip has the same belief.</p><button type="button" id="send">Copy a practice case</button><p id="sent" role="status"></p></div></div>` : ""}</div>`;
      if (top) $("#send").onclick = () => copy(caseLink([data.beliefs.findIndex((b) => b.id === top.beliefs[0]), "Pip needs you", "Pip is sure about something that isn't true. Find it, prove it, and teach Pip better.", 'print("hello")']), $("#sent"), "Copied. Anyone with the link can play it.");
      $("#scanned").scrollIntoView({ block: "start" });
    };
  }

  // ---- write a case for somebody else ----------------------------------
  function make() {
    world("lime");
    draw(`${toolTop("make", band("Build your own wrong Pip.", "Pick a belief, write a story around it, and send the link to your class or a friend.", rail("make")))}
      <form class="page bench" id="make"><div class="stack">
        <div><label for="mt">Title</label><input id="mt" maxlength="80" value="The missing sandwich"></div>
        <div><label for="ms">Story, without giving it away</label><textarea id="ms" class="prose" rows="3" maxlength="400">Pip runs the school canteen. The orders keep coming out wrong.</textarea></div>
        <div><label for="mc">First program they'll see</label><textarea id="mc" class="editor" rows="5" maxlength="1500" spellcheck="false" autocapitalize="off">orders = ["roti", "rice"]
print(len(orders))</textarea></div>
        <p class="no" role="alert"></p><div class="row"><button class="primary">Copy the link</button><button type="button" id="try">Play it yourself</button></div><p id="made" role="status"></p></div>
        <div class="stack"><div class="preview"><div class="sign"><strong></strong><span></span></div><div class="preview-pip">${body("sure")}<i class="ball">?</i><p class="says"></p></div></div><fieldset><legend><strong>What does this Pip believe?</strong></legend>${data.beliefs.map((b, i) => `<label class="belief" style="--c:${COLORS[i]}"><input type="radio" name="mb" value="${i}" ${i === 6 ? "checked" : ""}><span>${esc(b.text)}</span></label>`).join("")}</fieldset></div></form>`);
    // What the student will meet, redrawn as you type.
    const preview = () => {
      const i = Number($("[name=mb]:checked").value), r = ask("probe", `c${i}`, $("#mc").value);
      $(".preview strong").textContent = $("#mt").value || "Pip needs you";
      $(".preview .sign span").textContent = $("#ms").value;
      $(".preview .ball").style.background = COLORS[i];
      $(".preview .says").textContent = r.ok ? `It prints ${r.pip.replace(/\n/g, ", ") || "nothing"}. Easy.` : "I can't read that program yet.";
    };
    $("#make").addEventListener("input", preview);
    preview();
    const build = () => {
      const b = Number($("[name=mb]:checked").value), code = $("#mc").value, r = ask("probe", `c${b}`, code);
      const wrong = !r.ok ? r.message : r.pip !== r.real ? "Pip already gets this first program wrong, which gives the belief away. Start with one Pip gets right." : "";
      $("[role=alert]").textContent = wrong;
      return wrong ? null : caseLink([b, $("#mt").value.trim(), $("#ms").value.trim(), code]);
    };
    $("#make").onsubmit = (e) => { e.preventDefault(); const link = build(); if (link) { sound("proven"); copy(link, $("#made"), "Copied. The whole case is inside the link, so there's nothing to upload."); } };
    $("#try").onclick = () => { const link = build(); if (link) location.hash = link.split("#")[1]; };
  }
  return { xray, quiz: () => xray(true), scan, make, classroom: { code: data.check.pre[2], answers: read(CLASS.join("\n")) } };
}
