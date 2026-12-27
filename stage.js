// The moving parts: rubbing things out, the ideas in Pip's head, and the wipe between pages.
import { play } from "./art.js";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const INK = "#120c3a";

// Eraser crumbs that fall from a point on the screen.
export function crumble(x, y, count = 3, colors = ["#ff8fb3", "#ffb3cb", "#dcff3c"]) {
  if (calm() || document.querySelectorAll(".crumb").length > 90) return;
  for (let i = 0; i < count; i++) {
    const c = document.createElement("i");
    c.className = "crumb";
    c.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};width:${5 + Math.random() * 9}px;height:${4 + Math.random() * 6}px`;
    document.body.append(c);
    const dx = Math.random() * 160 - 80, up = -20 - Math.random() * 70, down = 180 + Math.random() * 320;
    c.animate([{ transform: "none" }, { transform: `translate(${dx * .5}px, ${up}px) rotate(${dx * 2}deg)`, offset: .25, easing: "ease-in" }, { transform: `translate(${dx}px, ${down}px) rotate(${dx * 6}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 600, easing: "ease-out" }).onfinish = () => c.remove();
  }
}
export function burst(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 12; i++) crumble(r.left + r.width * Math.random(), r.top + r.height * Math.random(), 4, ["#ff8fb3", "#dcff3c", "#8fe3ff", "#ffa02e", "#ffffff"]);
}

// Something written on top of something true. Move Pip over it to rub it off.
// root holds the true content; write(ctx, width, height) draws the wrong one.
export function rubOut(root, write, { sound = () => false, done = () => {} } = {}) {
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  canvas.setAttribute("aria-hidden", "true");
  const eraser = document.createElement("div");
  eraser.className = "eraser";
  eraser.setAttribute("aria-hidden", "true");
  root.append(canvas, eraser);
  const COLS = 26, ROWS = 8, cells = new Set();
  let w, h, last = null, finished = false, heard = 0, brush;

  const paint = (again) => {
    const r = root.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    if (!root.offsetWidth || (again !== true && w === root.offsetWidth && h === root.offsetHeight)) return;
    w = root.offsetWidth; h = root.offsetHeight;
    canvas.width = w * k; canvas.height = h * k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    brush = Math.max(34, Math.min(h * .42, 92));
    cells.clear(); last = null;
    write(ctx, w, h);
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    root.classList.add("rubbed");
    burst(root);
    done();
  };
  const stroke = (x, y) => {
    if (finished) return;
    const from = last || { x: x - 1, y };
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // A few rough passes, so the edge looks rubbed and not cut.
    for (let i = 0; i < 4; i++) {
      const j = () => (Math.random() - .5) * brush * .35;
      ctx.globalAlpha = i ? .55 : 1;
      ctx.lineWidth = brush * (i ? .5 : .78);
      ctx.beginPath(); ctx.moveTo(from.x + (i && j()), from.y + (i && j())); ctx.lineTo(x + (i && j()), y + (i && j())); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (brush / 3)));
    for (let s = 0; s <= steps; s++) {
      const px = from.x + (x - from.x) * s / steps, py = from.y + (y - from.y) * s / steps;
      for (let c = 0; c < COLS; c++) for (let q = 0; q < ROWS; q++) {
        if (Math.hypot((c + .5) * w / COLS - px, (q + .5) * h / ROWS - py) < brush * .45) cells.add(c * ROWS + q);
      }
    }
    eraser.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-28, Math.min(28, (x - from.x) * 1.4))}deg)`;
    last = { x, y };
    const r = root.getBoundingClientRect();
    if (Math.random() < .5) crumble(r.left + x, r.top + y + brush * .3, 1);
    if (performance.now() - heard > 110) { heard = performance.now(); play("rub", sound()); }
    if (cells.size > COLS * ROWS * .62) finish();
  };
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; };
  root.addEventListener("pointerenter", () => { last = null; root.classList.add("rubbing"); });
  root.addEventListener("pointerleave", () => { last = null; root.classList.remove("rubbing"); });
  root.addEventListener("pointermove", (e) => stroke(...at(e)));
  root.addEventListener("pointerdown", (e) => stroke(...at(e)));

  paint();
  document.fonts.load('40px "Patrick Hand"').then(() => { if (!cells.size) paint(true); });
  const watch = new ResizeObserver(() => { if (!root.isConnected) watch.disconnect(); else if (!finished) paint(); });
  watch.observe(root);

  // For keyboards, impatience, and reduced motion.
  const auto = () => {
    if (finished) return;
    if (calm()) { finish(); return; }
    root.classList.add("rubbing");
    const start = performance.now();
    const go = (now) => {
      if (finished || !root.isConnected) { root.classList.remove("rubbing"); return; }
      const t = Math.min(1, (now - start) / 1100);
      stroke(w * t, h * (.5 + .42 * Math.sin(t * Math.PI * 13)));
      if (t < 1) requestAnimationFrame(go); else { finish(); root.classList.remove("rubbing"); }
    };
    requestAnimationFrame(go);
  };
  return { auto };
}

// A painted slab with writing on it, for rubOut.
export const slab = (text, { color = "#ff8fb3", font = "Patrick Hand", size = .72, lines = false } = {}) => (ctx, w, h) => {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#ffffff30"; ctx.lineWidth = 3;
  for (let x = -h; x < w; x += 13) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h * .8, 0); ctx.stroke(); }
  ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let px = h * size, rows = [text];
  const wrap = () => {
    ctx.font = `${px}px "${font}", cursive`;
    if (!lines) return [text];
    const out = [""];
    for (const word of text.split(" ")) {
      const next = `${out[out.length - 1]} ${word}`.trim();
      if (ctx.measureText(next).width > w * .86 && out[out.length - 1]) out.push(word); else out[out.length - 1] = next;
    }
    return out;
  };
  for (; px > 14; px -= 2) { rows = wrap(); if (rows.length * px * 1.1 < h * .88 && rows.every((r) => ctx.measureText(r).width < w * .9)) break; }
  rows.forEach((r, i) => ctx.fillText(r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * px * 1.1 + px * .04));
};

// The program leaves the editor as a slip of paper and goes into Pip's head.
export function feed(box, head) {
  if (calm()) return;
  const a = box.getBoundingClientRect(), b = head.getBoundingClientRect(), slip = document.createElement("pre");
  slip.className = "slip";
  slip.setAttribute("aria-hidden", "true");
  slip.textContent = box.value;
  slip.style.cssText = `left:${a.left}px;top:${a.top}px;width:${Math.min(a.width, 420)}px`;
  document.body.append(slip);
  const dx = b.left + b.width / 2 - a.left - slip.offsetWidth / 2, dy = b.top + b.height * .25 - a.top - slip.offsetHeight / 2;
  slip.animate([{ transform: "none" }, { transform: `translate(${dx * .45}px, ${dy * .5 - 110}px) rotate(9deg) scale(.8)`, offset: .5 }, { transform: `translate(${dx}px, ${dy}px) rotate(-6deg) scale(.12)`, opacity: .6 }], { duration: 620, easing: "cubic-bezier(.5, 0, .3, 1)" }).onfinish = () => slip.remove();
}

// A rubber stamp, slammed on the page. The same news is always written on the page too.
export function stamp(text, bad = false) {
  if (calm()) return;
  document.querySelector(".slam")?.remove();
  const s = document.createElement("div");
  s.className = `slam ${bad ? "bad" : ""}`;
  s.setAttribute("aria-hidden", "true");
  s.textContent = text;
  document.body.append(s);
  document.getElementById("app").animate([{ transform: "none" }, { transform: "translateY(7px)", offset: .3 }, { transform: "translateY(-3px)", offset: .6 }, { transform: "none" }], { duration: 260, delay: 170 });
  s.animate([{ transform: "scale(3.4) rotate(-20deg)", opacity: 0 }, { transform: "scale(1) rotate(-9deg)", opacity: 1, offset: .16, easing: "cubic-bezier(.2, 1.6, .5, 1)" }, { transform: "scale(1.02) rotate(-9deg)", opacity: 1, offset: .8 }, { transform: "scale(1) rotate(-9deg)", opacity: 0 }], { duration: 1250 }).onfinish = () => s.remove();
}

// A torch for the attic. Pip can't stand the light: hold it on Pip and Pip ducks and hides somewhere else.
const SPOTS = [186, 456, 734];
export function shine(root, spotted) {
  const lit = root.querySelector(".lit"), area = root.parentElement, still = calm();
  let mine = false, spot = 1, x = 0, y = 0, seen = 0, count = 0, before = 0, busy = false;
  const at = (nx, ny) => { x = nx; y = ny; lit.style.setProperty("--x", `${x}px`); lit.style.setProperty("--y", `${y}px`); };
  const hide = () => root.style.setProperty("--spot", `${SPOTS[spot] - 60}px`);
  const pipNow = () => { const a = root.getBoundingClientRect(), e = root.querySelector(".only-eyes").getBoundingClientRect(); return { x: e.left + e.width / 2 - a.left, y: e.top + e.height / 2 - a.top }; };
  hide();
  const start = pipNow();
  at(still ? start.x : root.offsetWidth * .5, still ? start.y : root.offsetHeight * .4);
  if (!still) {
    const loop = (t) => {
      if (!root.isConnected) return;
      const dt = Math.min(.05, (t - before) / 1000); before = t;
      if (!mine) at(root.offsetWidth * (.5 + .3 * Math.sin(t / 1700)), root.offsetHeight * (.45 + .2 * Math.sin(t / 1150)));
      const p = pipNow();
      seen = !busy && Math.hypot(p.x - x, p.y - y) < root.offsetHeight * .15 ? seen + dt : 0;
      if (seen > .55) {
        busy = true; seen = 0;
        root.classList.add("ducked");
        if (mine) spotted(++count);
        setTimeout(() => { spot = (spot + 1 + Math.floor(Math.random() * 2)) % 3; hide(); setTimeout(() => { root.classList.remove("ducked"); busy = false; }, 260); }, 520);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame((t) => { before = t; loop(t); });
  }
  const look = (e) => { mine = true; const r = lit.getBoundingClientRect(); at(Math.max(0, Math.min(r.width, e.clientX - r.left)), Math.max(0, Math.min(r.height, e.clientY - r.top))); };
  // A mouse carries the torch from anywhere on the page. A finger has to start in the attic, and then it keeps hold.
  const roam = (e) => { if (!root.isConnected) area.removeEventListener("pointermove", roam); else if (e.pointerType === "mouse") look(e); };
  area.addEventListener("pointermove", roam);
  root.addEventListener("pointerdown", (e) => { root.setPointerCapture(e.pointerId); look(e); });
  root.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") look(e); });
}

// Real Python leans in from the side of the screen, says its answer, and leaves.
export function lean(art, text, agrees) {
  if (calm()) return;
  document.querySelector(".visitor")?.remove();
  const v = document.createElement("div");
  v.className = "visitor";
  v.setAttribute("aria-hidden", "true");
  v.innerHTML = `<p class="says"></p>${art}`;
  v.querySelector(".says").textContent = `${agrees ? "Correct." : "No."} ${text.length > 40 ? "It's on the tape." : text.replace(/\n/g, ", ") || "Nothing at all."}`;
  document.body.append(v);
  v.animate([{ transform: "translateX(105%)" }, { transform: "translateX(0)", offset: .16, easing: "ease-in-out" }, { transform: "translateX(2%)", offset: .82, easing: "ease-in" }, { transform: "translateX(105%)" }], { duration: 2900, easing: "cubic-bezier(.2, 1.3, .4, 1)" }).onfinish = () => v.remove();
}

// The window in Pip's head: one ball for every belief that still fits.
const BALLS = ["#dcff3c", "#8fe3ff", "#ffa02e", "#ffffff", "#b79bff", "#5ff0b0", "#ff6f59", "#ffd9e6", "#ffe45c", "#7fa8ff"];
export function mind(canvas, total) {
  const ctx = canvas.getContext("2d");
  let balls = [], pops = [], w = 0, h = 0, poke = null, before = 0;
  const size = () => {
    const k = Math.min(2, devicePixelRatio || 1);
    if (canvas.offsetWidth === w && canvas.offsetHeight === h) return;
    w = canvas.offsetWidth; h = canvas.offsetHeight;
    canvas.width = w * k; canvas.height = h * k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  };
  size();
  const base = () => Math.sqrt(w * h / Math.max(10, balls.length)) * .36;
  balls = Array.from({ length: total }, (_, i) => ({ x: w * (.1 + .8 * ((i * .618) % 1)), y: h * (.2 + .6 * ((i * .37) % 1)), vx: (i % 2 ? 1 : -1) * (30 + i % 10 * 5), vy: (i % 3 - 1) * 40 + 15, r: 0, color: BALLS[i % BALLS.length] }));
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); poke = { x: e.clientX - r.left, y: e.clientY - r.top }; });
  canvas.addEventListener("pointerleave", () => { poke = null; });
  const draw = (dt) => {
    ctx.clearRect(0, 0, w, h);
    const alone = balls.length === 1, goal = alone ? Math.min(w, h) * .38 : base();
    for (const b of balls) {
      b.r += (goal - b.r) * Math.min(1, dt * 7);
      if (alone) { b.vx += (w / 2 - b.x) * dt * 9; b.vy += (h / 2 - b.y) * dt * 9; b.vx *= 1 - dt * 3; b.vy *= 1 - dt * 3; }
      if (poke) { const dx = b.x - poke.x, dy = b.y - poke.y, d = Math.hypot(dx, dy) || 1; if (d < b.r + 26) { b.vx += dx / d * 900 * dt; b.vy += dy / d * 900 * dt; } }
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 190) { b.vx *= 190 / speed; b.vy *= 190 / speed; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); } if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); } if (b.y > h - b.r) { b.y = h - b.r; b.vy = -Math.abs(b.vy); }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = a.r + b.r - d;
      if (over <= 0) continue;
      const nx = dx / d, ny = dy / d, hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      a.x -= nx * over / 2; a.y -= ny * over / 2; b.x += nx * over / 2; b.y += ny * over / 2;
      if (hit > 0) { a.vx -= hit * nx; a.vy -= hit * ny; b.vx += hit * nx; b.vy += hit * ny; }
    }
    for (const b of balls) {
      ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, Math.max(0, b.r), 0, 7); ctx.fill();
      ctx.fillStyle = INK; ctx.font = `${b.r * 1.3}px "Bagel Fat One", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (b.right) {
        ctx.strokeStyle = INK; ctx.lineWidth = b.r * .24; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(b.x - b.r * .42, b.y + b.r * .04); ctx.lineTo(b.x - b.r * .08, b.y + b.r * .38); ctx.lineTo(b.x + b.r * .46, b.y - b.r * .34); ctx.stroke();
      } else ctx.fillText(alone ? "!" : "?", b.x, b.y + b.r * .06);
    }
    pops = pops.filter((p) => (p.t += dt * 2.4) < 1);
    for (const p of pops) {
      ctx.strokeStyle = p.color; ctx.globalAlpha = 1 - p.t; ctx.lineWidth = 5 * (1 - p.t);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * p.r * (.6 + p.t), p.y + Math.sin(a) * p.r * (.6 + p.t)); ctx.lineTo(p.x + Math.cos(a) * p.r * (1 + p.t * 1.5), p.y + Math.sin(a) * p.r * (1 + p.t * 1.5)); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  };
  const still = calm();
  const loop = (now) => {
    if (!canvas.isConnected) return;
    size();
    draw(Math.min(.04, (now - before) / 1000)); before = now;
    requestAnimationFrame(loop);
  };
  const settle = () => { for (let i = 0; i < 60; i++) draw(.03); };
  if (still) document.fonts.load('40px "Bagel Fat One"').then(() => { size(); settle(); }); else requestAnimationFrame((t) => { before = t; loop(t); });
  // Show how many ideas are left, or "right" once Pip has learned the real one.
  return (left) => {
    if (left === "right") { pops.push(...balls.map((b) => ({ ...b, t: 0 }))); balls = [{ x: w / 2, y: h / 2, vx: 0, vy: 0, r: 0, color: "#5ff0b0", right: true }]; if (still) settle(); return; }
    while (balls.length > left) pops.push({ ...balls.pop(), t: 0 });
    if (still) { pops = []; settle(); }
  };
}

// Pip rubs the old page away before the new one appears.
let turn = 0;
export function wipe(swap) {
  if (calm()) { swap(); return; }
  const mine = ++turn;
  document.querySelector(".wipe")?.remove();
  const svg = document.createElement("div");
  svg.className = "wipe";
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="1" d="M-20 6L120 14L-20 30L120 40L-20 56L120 66L-20 82L120 96" fill="none" stroke="#ff8fb3" stroke-width="25" stroke-linejoin="round"/></svg>';
  document.body.append(svg);
  const path = svg.querySelector("path");
  path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, easing: "cubic-bezier(.5,0,.4,1)", fill: "forwards" }).onfinish = () => {
    if (mine !== turn) return;
    swap();
    path.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }], { duration: 420, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }).onfinish = () => svg.remove();
  };
}

// Calls back with how far a tall section has been scrolled, from 0 to 1.
export function scrolled(section, tell) {
  const look = () => {
    if (!section.isConnected) { removeEventListener("scroll", look); removeEventListener("resize", look); return; }
    const r = section.getBoundingClientRect();
    tell(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))));
  };
  addEventListener("scroll", look, { passive: true });
  addEventListener("resize", look);
  look();
}
