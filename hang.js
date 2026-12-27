// Everything that hangs: the menu on its string, the Pip you pull, and the blind with every feature on it.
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

export function hang(bar, { features, sound }) {
  const tags = [...bar.querySelectorAll("nav a")], cord = bar.querySelector(".cord"), all = [...tags, cord];
  cord.insertAdjacentHTML("beforeend", `<i class="string"></i>${body("open")}<b>Pull</b>`);
  const swing = pendulums(all, (bobs) => bobs.forEach((b) => { b.el.style.rotate = `${b.a.toFixed(2)}deg`; }));
  let was = scrollY;
  addEventListener("scroll", () => { const d = scrollY - was; was = scrollY; if (Math.abs(d) < 400) swing.push(cap(d, 60) * 1.5); }, { passive: true });
  bar.addEventListener("pointermove", (e) => { const i = index(all, e.target); if (i >= 0 && e.pointerType === "mouse") swing.push(cap(e.movementX, 14) * -2.2, i); });

  // Pull the cord down far enough and the blind follows. A press or the Enter key works too.
  let from = null, pulled = 0;
  const stretch = (y) => { pulled = Math.max(0, y); cord.style.setProperty("--pull", `${pulled}px`); };
  cord.onpointerdown = (e) => { from = e.clientY; cord.setPointerCapture(e.pointerId); cord.classList.add("held"); };
  cord.onpointermove = (e) => { if (from !== null) stretch(Math.min(170, (e.clientY - from) * .9)); };
  const release = () => { from = null; cord.classList.remove("held"); };
  cord.onpointerup = () => { const far = pulled > 46; release(); stretch(0); if (far) { cord.dataset.done = "1"; show(); } };
  cord.onpointercancel = () => { release(); stretch(0); };
  cord.onclick = () => { if (cord.dataset.done) { delete cord.dataset.done; return; } swing.push(120, all.length - 1); show(); };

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
  function show() {
    if (blind.open) return;
    setTimeout(() => { delete cord.dataset.done; }, 400);
    blind.innerHTML = `<div class="sheet-of"><h2 class="big">Everything in one pull</h2><div class="cords">${features().map(([title, items], g) => `<section><h3>${title}</h3><ul>${items.map(([href, name, about], i) => `<li style="--c:${["#dcff3c", "#8fe3ff", "#ffa02e", "#ffffff", "#c9b6ff", "#5ff0b0", "#ffe45c"][(i + g * 2) % 7]}"><a href="${href}"><b>${name}</b><span>${about}</span></a></li>`).join("")}</ul></section>`).join("")}</div></div>
      <button class="rail"><span>Let it up</span></button>`;
    blind.showModal();
    document.documentElement.classList.add("blind-down");
    sound("rub");
    const chains = [...blind.querySelectorAll("ul")].map((ul) => {
      const notes = [...ul.children];
      return { notes, p: pendulums(notes, (bobs) => { let x = 0; bobs.forEach((b) => { x -= Math.sin(b.a * Math.PI / 180) * 60; b.el.style.transform = `translateX(${cap(x, 60).toFixed(1)}px) rotate(${b.a.toFixed(2)}deg)`; }); }) };
    });
    if (!calm()) {
      blind.animate([{ transform: "translateY(-104%)" }, { transform: "translateY(2.5%)", offset: .62, easing: "ease-in-out" }, { transform: "translateY(-1.2%)", offset: .82 }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.3, .1, .4, 1)" });
      setTimeout(() => chains.forEach((c, k) => c.p.push(k % 2 ? -55 : 55)), 330);
    }
    blind.onpointermove = (e) => { if (e.pointerType === "mouse") for (const c of chains) { const i = index(c.notes, e.target); if (i >= 0) c.p.push(cap(e.movementX, 12) * -1.4, i); } };
    blind.querySelector(".rail").onclick = () => shut();
    blind.querySelectorAll("a").forEach((a) => { a.onclick = () => shut(true); });
  }
  blind.oncancel = (e) => { e.preventDefault(); shut(); };
  return { show };
}
