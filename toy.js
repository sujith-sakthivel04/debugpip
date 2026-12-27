// The front page: ten wrong ideas you can pick up, throw, and rub out on Pip.
import { body, play } from "./art.js";
import { burst, calm, crumble } from "./stage.js";

// What Pip thinks, and what comes up from underneath when you rub it.
export const IDEAS = [
  ["digits_add", '"2" + "3"', "makes 5", "makes 23", "#dcff3c"],
  ["div_whole", "10 / 4", "is 2", "is 2.5", "#ff6f59"],
  ["one_indexed", "a[1]", "is first", "is second", "#ffe45c"],
  ["range_inclusive", "range(1, 5)", "has a 5", "stops at 4", "#ffa02e"],
  ["copy_assign", "b = a", "is a copy", "same list", "#8fe3ff"],
  ["sort_returns", "a.sort()", "gives a list", "gives None", "#7fa8ff"],
  ["string_mutates", "s.upper()", "changes s", "makes a new s", "#ffd9e6"],
  ["or_distributes", "x == 1 or 2", "checks both", "always true", "#b79bff"],
  ["loop_var_writes", "for x in a", "x edits a", "x is a label", "#5ff0b0"],
  ["default_fresh", "f(a=[])", "new each call", "made once", "#ffffff"],
];
const SAYS = ["Hey! That tickles.", "Oh. Really?", "I was so sure.", "Are you certain?", "Huh. Who knew.", "Do that one again?", "My head feels lighter.", "So I was wrong?", "One more. Go on.", "Wow. I was wrong ten times."];

const letters = (text) => text.split(" ").map((word) => `<i class="word" aria-hidden="true">${[...word].map((c) => `<b>${c}</b>`).join("")}</i>`).join(" ");

export const toyHtml = (actions) => `<section class="toy">
  <div class="toy-words"><h1 aria-label="Pip is wrong about Python. Find out why.">${letters("Pip is wrong about Python.")} <span>${letters("Find out why.")}</span></h1>
    <p class="lead" id="toy-news" role="status">These are Pip's ideas. Grab one and scrub it on Pip.</p><div class="row">${actions}<button class="quiet" id="rub-one">Rub one out for me</button></div></div>
  <div class="toy-pip"><p class="says">All of these are true.</p>${body("open")}</div>
  ${IDEAS.map(([id, code, wrong, , color]) => `<button class="idea" data-idea="${id}" style="--c:${color}"><code>${code.replace(/"/g, "&quot;")}</code><span>${wrong}</span></button>`).join("")}</section>`;

export function toy(root, { sound }) {
  const pipBox = root.querySelector(".toy-pip"), says = pipBox.querySelector(".says"), news = root.querySelector("#toy-news"), auto = root.querySelector("#rub-one");
  const still = calm(), drawing = () => pipBox.querySelector("svg"); // Pip is redrawn once every idea is gone.
  let w = 0, h = 0, r = 0, pipAt, words, held = null, done = 0, before = 0, awake = true;
  const balls = [...root.querySelectorAll(".idea")].map((el, i) => ({ el, i, x: 0, y: 0, vx: 0, vy: 0, turn: 0, rubbed: 0, wait: i * .13, out: false, goal: null, restX: -99, restY: -99, calm: 0 }));

  root.classList.toggle("still", still);

  // Every letter of the headline sits on a spring, so ideas can knock it about.
  const type = [...root.querySelectorAll("h1 b")].map((el) => ({ el, x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0, turn: 0 }));
  const settle = () => { const a = root.getBoundingClientRect(); type.forEach((l) => { l.el.style.transform = ""; l.dx = l.dy = l.vx = l.vy = l.turn = 0; const q = l.el.getBoundingClientRect(); l.x = q.left - a.left + q.width / 2; l.y = q.top - a.top + q.height / 2; l.r = q.width * .5; }); };
  const spring = (dt) => {
    for (const l of type) {
      for (const b of balls) {
        if (!b.out) continue;
        const dx = l.x + l.dx - b.x, dy = l.y + l.dy - b.y, d = Math.hypot(dx, dy) || 1, over = r + l.r - d;
        if (over > 0) { l.vx += dx / d * over * 95 * dt * 10; l.vy += dy / d * over * 95 * dt * 10; }
      }
      const quiet = Math.abs(l.dx) + Math.abs(l.dy) + Math.abs(l.vx) + Math.abs(l.vy) < .6;
      if (quiet) { if (l.moved) { l.el.style.transform = ""; l.dx = l.dy = l.vx = l.vy = 0; l.moved = false; } continue; }
      l.vx += -l.dx * 210 * dt; l.vy += -l.dy * 210 * dt; l.vx *= 1 - 7 * dt; l.vy *= 1 - 7 * dt;
      l.dx += l.vx * dt; l.dy += l.vy * dt; l.moved = true;
      l.el.style.transform = `translate(${l.dx.toFixed(1)}px, ${l.dy.toFixed(1)}px) rotate(${(l.dx * .5).toFixed(1)}deg)`;
    }
  };

  const measure = () => {
    w = root.clientWidth; h = root.clientHeight;
    const a = root.getBoundingClientRect(), b = drawing().getBoundingClientRect();
    pipAt = { middle: b.left - a.left + b.width / 2, left: b.left - a.left + b.width * .19, right: b.left - a.left + b.width * .81, top: b.top - a.top + b.height * .1 };
    const lead = news.getBoundingClientRect(), row = [...root.querySelectorAll(".toy-words .row > *")].map((e) => e.getBoundingClientRect());
    words = { top: lead.top - a.top, right: Math.max(...row.map((q) => q.right)) - a.left + 8, bottom: Math.max(...row.map((q) => q.bottom)) - a.top + 6 };
    root.style.setProperty("--fit", `${Math.max(90, h - words.bottom - 4)}px`); // Small enough to roll along under the buttons.
    r = balls[0].el.offsetWidth / 2;
    settle();
    if (w - pipAt.right < r * 2.1) pipAt.right = w; // Too narrow for an idea to fit beside Pip.
  };
  const place = (b) => { b.el.style.transform = `translate(${b.x - r}px, ${b.y - r}px) rotate(${b.turn}deg)`; };
  // An idea that has hardly moved for a while is drawn at rest, whatever the pile does underneath.
  const rest = (b, dt) => {
    const far = Math.hypot(b.x - b.restX, b.y - b.restY), pushed = Math.hypot(b.vx, b.vy) > 150;
    if (b === held || b.goal || far > (pushed ? 3 : 7)) { b.restX = b.x; b.restY = b.y; b.calm = 0; } else b.calm += dt;
    if (b.calm < .5) place(b);
  };
  const onPip = (b, slack = 0) => b.x > pipAt.left - slack && b.x < pipAt.right + slack && b.y > pipAt.top - slack;
  const talk = (text, squash = true) => {
    says.textContent = text;
    if (!still && squash) drawing().animate([{ transform: "scale(1.09, .9)" }, { transform: "scale(.95, 1.07)" }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  };

  const erase = (b) => {
    if (b.gone) return;
    b.gone = true; b.goal = null; done++;
    const [, code, , truth] = IDEAS[b.i];
    b.el.classList.add("true");
    b.el.querySelector("span").textContent = truth;
    b.el.setAttribute("aria-label", `${code} ${truth}. Rubbed out.`);
    const all = done === balls.length;
    talk(SAYS[done - 1]);
    news.textContent = all ? "That's all ten. In each case below, Pip believes just one of them, and you have to prove which." : `${code} ${truth}. ${done} of ${balls.length} rubbed out.`;
    sound(all ? "solved" : "proven");
    if (all) { auto.remove(); burst(pipBox); drawing().outerHTML = body("learned"); }
    else if (!still) { const a = root.getBoundingClientRect(); crumble(a.left + b.x, a.top + b.y, 14); }
  };

  const start = () => {
    measure();
    balls.forEach((b, i) => {
      const cols = Math.max(1, Math.floor(w / (r * 2.05)));
      if (still) { // No motion: the ideas sit in rows along the floor, clear of Pip.
        const free = Array.from({ length: cols * 8 }, (_, k) => ({ x: r * 1.05 + (k % cols) * r * 2.05, y: h - r - Math.floor(k / cols) * r * 2.05 })).filter((p) => p.x < pipAt.left - r || p.x > pipAt.right + r).sort((a, c) => c.y - a.y || (a.y > h - r * 2 ? a.x - c.x : c.x - a.x));
        Object.assign(b, free[i], { out: true });
      } else Object.assign(b, { x: pipAt.middle, y: pipAt.top });
      place(b);
    });
  };

  // Ideas fall behind the words to the floor. One that is left on the pile there leans to the right until it rolls clear.
  const overWords = (b) => b.y + r > words.top - r && b.y - r < words.bottom && b.x - r < words.right;

  const step = (dt) => {
    for (const b of balls) {
      if (b === held) continue;
      if (!b.out) { // Ideas pop out of Pip's head one after another.
        b.wait -= dt;
        if (b.wait > 0) { b.el.style.opacity = 0; continue; }
        b.out = true; b.free = .7; b.el.style.opacity = 1;
        b.vx = (b.i % 2 ? 1 : -1.7) * (120 + (b.i * 97) % 340); b.vy = -620 - (b.i * 53) % 260;
      }
      if (b.goal) { // Flying to Pip because someone pressed the button.
        const dx = b.goal.x - b.x, dy = b.goal.y - b.y;
        b.vx = dx * 9; b.vy = dy * 9;
        if (Math.hypot(dx, dy) < 24) { b.rubbed += dt * 2.2; b.x += Math.sin(performance.now() / 34) * 13; if (b.rubbed > 1) erase(b); }
      } else b.vy += 1900 * dt;
      b.vx *= 1 - (Math.abs(b.vx) < 60 && !b.goal ? 4 : .35) * dt; // A slow roll comes to a stop.
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.free = Math.max(0, (b.free || 0) - dt);
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * .7; } if (b.x > w - r) { b.x = w - r; b.vx = -Math.abs(b.vx) * .7; }
      if (b.y < r && b.vy < 0 && !b.goal) { b.y = r; b.vy *= -.5; }
      if (b.y > h - r) { b.y = h - r; b.vy = Math.abs(b.vy) < 70 ? 0 : -Math.abs(b.vy) * .56; b.vx *= 1 - 2.4 * dt; }
      if (!b.goal && overWords(b)) b.vx += 520 * dt;
      // Loose ideas bounce off Pip.
      if (!b.free && !b.goal) {
        const nx = Math.max(pipAt.left, Math.min(b.x, pipAt.right)), ny = Math.max(pipAt.top, b.y), dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy);
        if (d === 0) { const left = pipAt.right === w || b.x < pipAt.middle; b.vx = left ? -420 : 420; b.x += left ? -9 : 9; }
        else if (d < r) {
          const ux = dx / d, uy = dy / d, into = b.vx * ux + b.vy * uy;
          b.x += ux * (r - d); b.y += uy * (r - d);
          if (into < 0) { const k = into > -90 ? 1 : 1.55; b.vx -= k * into * ux; b.vy -= k * into * uy; }
          if (into < -520 && done < balls.length) talk("Ow!");
        }
      }
      b.turn += b.vx * dt * .22; b.turn *= 1 - Math.min(1, dt * 1.6);
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if (!a.out || !b.out || a.goal || b.goal) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = r * 2 - d;
      if (over <= 0) continue;
      const nx = dx / d, ny = dy / d, ma = a === held ? 0 : b === held ? 1 : .5, hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      a.x -= nx * over * ma; a.y -= ny * over * ma; b.x += nx * over * (1 - ma); b.y += ny * over * (1 - ma);
      if (hit > 0) { const k = hit * (hit < 90 ? .5 : .78); // A gentle touch does not bounce, or the pile would never lie still.
        a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; }
    }
    for (const b of balls) if (b.out) { b.x = Math.max(r, Math.min(w - r, b.x)); b.y = Math.min(h - r, b.y); }
    balls.forEach((b) => rest(b, dt));
  };

  const local = (e) => { const a = root.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top }; };
  for (const b of balls) {
    let last, moved = 0;
    b.el.onpointerdown = (e) => {
      if (e.button) return;
      held = b; moved = 0; last = { ...local(e), t: performance.now() };
      b.out = true; b.goal = null; b.el.style.opacity = 1;
      b.el.setPointerCapture(e.pointerId);
      b.el.classList.add("held");
      if (!done) news.textContent = "Now scrub it on Pip.";
    };
    b.el.onpointermove = (e) => {
      if (held !== b) return;
      const p = local(e), t = performance.now(), dt = Math.max(8, t - last.t) / 1000, far = Math.hypot(p.x - last.x, p.y - last.y);
      moved += far;
      b.x = Math.max(r, Math.min(w - r, p.x)); b.y = Math.max(r, Math.min(h - r, p.y));
      b.vx = b.vx * .5 + (p.x - last.x) / dt * .5; b.vy = b.vy * .5 + (p.y - last.y) / dt * .5;
      if (onPip(b, r * .5) && !b.gone) {
        b.rubbed += far / 420;
        b.el.style.setProperty("--rub", Math.min(1, b.rubbed));
        if (Math.random() < .5) crumble(e.clientX, e.clientY, 1);
        sound("rub");
        if (b.rubbed > 1) erase(b);
      }
      last = { ...p, t };
      if (still) place(b);
    };
    b.el.onpointerup = b.el.onpointercancel = () => {
      if (held !== b) return;
      held = null; b.el.classList.remove("held");
      const cap = 1700, v = Math.hypot(b.vx, b.vy);
      if (v > cap) { b.vx *= cap / v; b.vy *= cap / v; }
      if (moved < 6 && !still) { b.vy = -720; b.vx = (Math.random() - .5) * 300; talk(b.gone ? "Yes, I know that now." : "Obviously."); sound("tap"); }
    };
    b.el.onclick = (e) => { if (e.detail === 0 && !b.gone) rub(b); }; // From a keyboard.
  }
  const rub = (b) => {
    if (still) { erase(b); return; }
    b.out = true; b.el.style.opacity = 1; b.rubbed = 0;
    b.goal = { x: pipAt.middle, y: pipAt.top + (h - pipAt.top) * .45 };
  };
  auto.onclick = () => { const next = balls.find((b) => !b.gone && !b.goal); if (next) rub(next); };
  pipBox.addEventListener("click", () => talk(done ? "Rub another one on me." : "Everything I know is right."));

  start();
  document.fonts.ready.then(() => { if (root.isConnected) settle(); });
  new ResizeObserver((_, o) => { if (!root.isConnected) { o.disconnect(); return; } if (still) start(); else measure(); }).observe(root);
  if (still) return;
  new IntersectionObserver(([e], o) => { if (!root.isConnected) o.disconnect(); const was = awake; awake = e.isIntersecting; if (awake && !was) requestAnimationFrame((t) => { before = t; loop(t); }); }).observe(root);
  const loop = (now) => {
    if (!root.isConnected || !awake) return;
    const dt = Math.min(.032, (now - before) / 1000); before = now;
    step(dt / 2); step(dt / 2); spring(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame((t) => { before = t; loop(t); });
}
