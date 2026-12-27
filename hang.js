// The header is a pencil case: tabs rattle in it, the zip follows the scroll, and pulling Pip rolls down a map.
import { body } from "./art.js";
import { calm } from "./stage.js";

const cap = (x, most) => Math.max(-most, Math.min(most, x));

// Each thing is a small pendulum. They all sleep when nothing moves.
export function pendulums(things, draw) {
  const bobs = things.map((el, i) => ({ el, i, a: 0, v: 0, k: 70 + (i * 37) % 45 }));
  let awake = false, before = 0;
  const loop = (now) => {
    const dt = Math.min(.03, (now - before) / 1000); before = now;
    let moving = false;
    for (const b of bobs) {
      b.v += (-b.k * b.a - 2.4 * b.v) * dt; b.a += b.v * dt;
      if (Math.abs(b.a) + Math.abs(b.v) > .12) moving = true; else b.a = b.v = 0;
    }
    draw(bobs);
    if (moving && things[0].isConnected) requestAnimationFrame(loop); else awake = false;
  };
  return {
    push(force, only) {
      if (calm()) return;
      bobs.forEach((b, i) => { if (only === undefined || only === i) b.v = cap(b.v + force * (only === undefined && i % 2 ? .75 : 1), 260); });
      if (!awake) { awake = true; before = performance.now(); requestAnimationFrame(loop); }
    },
  };
}
const index = (list, target) => list.findIndex((el) => el.contains(target));

const FLAGS = ["#ffffff", "#ffe45c", "#ff8fb3", "#dcff3c", "#ffa02e", "#c9b6ff"];
// Three islands, drawn loosely enough to stretch behind whatever stands on them.
const land = (shore, color) => `<svg class="land" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${shore}" fill="none" stroke="#ffffff" stroke-width="16" stroke-linejoin="round" opacity=".45" vector-effect="non-scaling-stroke"/><path d="${shore}" fill="${color}" stroke="#120c3a" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
const LAND = [
  land("M9 12Q20 1 38 5T66 3Q88 2 93 17T95 44Q100 58 93 71T84 93Q68 101 50 95T20 97Q4 92 6 76T3 50Q8 38 4 28T9 12Z", "#5ff0b0"),
  land("M6 20Q8 5 26 4T54 6Q74 0 88 7T97 30Q91 42 96 56T92 86Q82 99 62 96T32 95Q12 99 6 85T7 58Q1 44 6 20Z", "#ffc53d"),
  land("M13 8Q32 0 50 5T84 6Q99 14 95 33T97 62Q99 82 84 92T52 95Q34 101 16 93T4 66Q9 50 4 36T13 8Z", "#ff9f8a"),
];
const TRAIL = `<svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M40 0C80 10 80 18 50 26S20 42 52 52S84 66 52 76S30 92 50 100" fill="none" stroke="#120c3a" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
const COMPASS = `<svg class="compass" viewBox="0 0 160 160" aria-hidden="true" stroke="#120c3a" stroke-width="5" stroke-linejoin="round"><circle cx="80" cy="80" r="56" fill="#fff"/><path d="M80 8L94 80H66Z" fill="#ff6f59"/><path d="M80 152L94 80H66Z" fill="#fff"/><path d="M8 80L80 66V94ZM152 80L80 66V94Z" fill="#8fe3ff"/><circle cx="80" cy="80" r="9" fill="#ffe45c"/></svg>`;

export function hang(bar, { features, sound }) {
  const tags = [...bar.querySelectorAll("nav a")], cord = bar.querySelector(".cord"), zip = bar.querySelector(".zip"), slider = zip.querySelector(".slider"), gap = zip.querySelector(".gap");
  cord.insertAdjacentHTML("beforeend", `<b>Pull to see<br>all features</b><i class="string"></i>${body("open")}`);
  // A jolt makes every tab hop and tilt, each in its own time.
  const rattle = pendulums(tags, (bobs) => bobs.forEach((b) => { b.el.style.transform = `translateY(${(-Math.abs(b.a) * .8).toFixed(1)}px) rotate(${(b.a * .4).toFixed(2)}deg)`; }));
  const sway = pendulums([cord], ([b]) => { cord.style.rotate = `${b.a.toFixed(2)}deg`; });

  // The zip is as far along as you are down the page. Drag it, and the page follows.
  const room = () => document.documentElement.scrollHeight - innerHeight;
  const slide = () => {
    const w = bar.clientWidth, at = 24 + (w - 48) * (room() > 4 ? Math.min(1, Math.max(0, scrollY / room())) : 0);
    slider.style.transform = `translateX(${at.toFixed(1)}px)`;
    gap.style.transform = `translateX(${(at - w).toFixed(1)}px)`;
  };
  let was = scrollY;
  addEventListener("scroll", () => { const d = scrollY - was; was = scrollY; slide(); if (Math.abs(d) < 400) { rattle.push(cap(d, 60) * 1.3); sway.push(cap(d, 60) * .9); } }, { passive: true });
  addEventListener("resize", slide);
  new ResizeObserver(slide).observe(document.body);
  let zipping = false;
  slider.onpointerdown = (e) => { zipping = true; slider.setPointerCapture(e.pointerId); };
  slider.onpointermove = (e) => { if (zipping) { const r = zip.getBoundingClientRect(); scrollTo(0, room() * Math.max(0, Math.min(1, (e.clientX - r.left - 24) / (r.width - 48)))); } };
  slider.onpointerup = slider.onpointercancel = () => { zipping = false; };
  bar.addEventListener("pointermove", (e) => { const i = index(tags, e.target); if (i >= 0 && e.pointerType === "mouse") rattle.push(cap(e.movementX, 14) * 2.2, i); });

  // Pip hangs on elastic. The map comes down behind while you pull, and drops the rest of the way when you let go.
  const FAR = 62, hem = document.createElement("div");
  hem.className = "hem";
  hem.setAttribute("aria-hidden", "true");
  bar.append(hem);
  let from = null, pulled = 0, moved = false;
  const stretch = (y) => { pulled = Math.max(0, y); const s = pulled / (1 + pulled / 420); cord.style.setProperty("--pull", `${s}px`); hem.style.setProperty("--pull", `${s}px`); cord.classList.toggle("far", pulled > FAR); };
  const face = (mood) => { const old = cord.querySelector("svg"); if (!old.classList.contains(`mood-${mood}`)) old.outerHTML = body(mood); };
  const letGo = () => { from = null; cord.classList.remove("grabbed"); hem.classList.remove("grabbed"); face("open"); stretch(0); };
  cord.onpointerdown = (e) => { if (e.button) return; from = [e.clientX, e.clientY]; moved = false; cord.setPointerCapture(e.pointerId); cord.classList.add("grabbed"); hem.classList.add("grabbed"); };
  cord.onpointermove = (e) => {
    if (from === null) return;
    if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) moved = true;
    stretch(e.clientY - from[1]);
    if (!calm()) cord.style.rotate = `${cap((from[0] - e.clientX) * .12, 24)}deg`;
    face(pulled > FAR ? "learned" : pulled > 12 ? "puzzled" : "open");
  };
  cord.onpointerup = () => { if (from === null) return; const far = pulled > FAR, start = parseFloat(cord.style.getPropertyValue("--pull")) || 0; letGo(); sway.push(90); if (far) show(start); };
  cord.onpointercancel = () => { letGo(); sway.push(60); };
  cord.onclick = (e) => { if (moved && e.detail) { moved = false; return; } sway.push(120); show(); }; // A tap or the Enter key. A drag has already had its say.

  const blind = document.createElement("dialog");
  blind.className = "blind";
  blind.setAttribute("aria-label", "Everything you can do here");
  document.body.append(blind);
  let closing = false;
  const shut = (quick = false) => {
    if (closing || !blind.open) return;
    const end = () => { closing = false; blind.close(); document.documentElement.classList.remove("blind-down"); };
    if (quick || calm()) { end(); return; }
    closing = true;
    blind.animate([{ transform: "none" }, { transform: "translateY(3%)", offset: .2 }, { transform: "translateY(-104%)" }], { duration: 420, easing: "ease-in" }).onfinish = end;
  };
  function show(start = 0) {
    if (blind.open) return;
    blind.innerHTML = `<div class="sheet-of"><h2 class="big">Everywhere you can go</h2><div class="cords">${features().map(([title, items], g) => `<section>${LAND[g]}<h3>${title}</h3><ul>${TRAIL}${items.map(([href, name, about], i) => `<li style="--c:${FLAGS[(i + g * 2) % FLAGS.length]}"><a href="${href}"><b>${name}</b><span>${about}</span></a></li>`).join("")}</ul></section>`).join("")}</div>${COMPASS}</div>
      <button class="rail"><span>Roll it up</span></button>`;
    blind.showModal();
    document.documentElement.classList.add("blind-down");
    sound("rub");
    const chains = [...blind.querySelectorAll("ul")].map((ul) => {
      const notes = [...ul.querySelectorAll("li")];
      return { notes, p: pendulums(notes, (bobs) => bobs.forEach((b) => { b.el.style.transform = `rotate(${(b.a * .45).toFixed(2)}deg)`; })) };
    });
    if (!calm()) {
      blind.animate([{ transform: `translateY(calc(-100% + ${start}px))` }, { transform: "translateY(2.5%)", offset: .62, easing: "ease-in-out" }, { transform: "translateY(-1.2%)", offset: .82 }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.3, .1, .4, 1)" });
      setTimeout(() => chains.forEach((c, k) => c.p.push(k % 2 ? -55 : 55)), 330);
    }
    blind.onpointermove = (e) => { if (e.pointerType === "mouse") for (const c of chains) { const i = index(c.notes, e.target); if (i >= 0) c.p.push(cap(e.movementX, 12) * -1.4, i); } };
    blind.querySelector(".rail").onclick = () => shut();
    blind.querySelectorAll("a").forEach((a) => { a.onclick = () => shut(true); });
  }
  blind.oncancel = (e) => { e.preventDefault(); shut(); };
  return { show: () => show() };
}
