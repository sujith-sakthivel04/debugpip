// Drawings, sound and small effects. Nothing here affects how the game is judged.
const N = "#120c3a";
const EYE = (x) => `<g class="eye"><circle cx="${x}" cy="49" r="8.5" fill="#fff" stroke-width="3"/><circle class="pupil" cx="${x}" cy="49" r="4" fill="${N}" stroke="none"/></g>`;
const FACES = {
  open: `${EYE(45)}${EYE(75)}<path d="M49 66q11 9 22 0"/>`,
  sure: '<path d="M38 50q7-7 14 0M68 50q7-7 14 0"/><path d="M48 66q12 11 24 0"/>',
  thinking: '<g class="ponder"><circle cx="45" cy="47" r="4"/><circle cx="75" cy="47" r="4"/></g><path d="M53 68h14"/><path d="M68 34l14-3"/>',
  puzzled: '<circle cx="45" cy="50" r="3.5" fill="#120c3a"/><circle cx="75" cy="50" r="3.5" fill="#120c3a"/><path d="M37 39l13-4M69 33l13 5M52 69q6-6 11 0t9-2"/>',
  learned: '<circle cx="45" cy="50" r="4" fill="#120c3a"/><circle cx="75" cy="50" r="4" fill="#120c3a"/><path d="M47 62q13 18 26 0z" fill="#fff"/>',
};
export const body = (mood) => `<svg viewBox="0 0 120 140" class="mood-${mood}" aria-hidden="true" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <g class="outline"><path class="arm" d="M24 98Q8 100 9 84"/><path class="arm wave" d="M96 98q15 1 15-15"/><path d="M27 26q2-15 18-15l37-3q13 0 13 14v62H25z" fill="#ff8fb3"/><path class="sleeve" d="M24 82h72v34q0 12-12 12H36q-12 0-12-12z"/></g>
  <path d="M26 93h68" stroke="#fff"/><g stroke="${N}">${FACES[mood]}</g></svg>`;
// Pip with a window into the head. The canvas for the window sits on top of it.
export const bigPip = (mood, words) => `<div class="big-pip"><p class="says">${words}</p><div class="skull"><svg viewBox="0 0 320 372" aria-hidden="true" fill="none" stroke="${N}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
  <path class="arm" d="M30 300Q2 296 8 256"/><path class="arm wave" d="M290 300q30 2 24-46"/><path d="M34 52q2-34 38-36l178-8q34 0 35 36v216H30z" fill="#ff8fb3"/><rect x="54" y="36" width="212" height="122" rx="26" fill="${N}"/>
  <path class="sleeve" d="M24 250h272v78q0 30-30 30H54q-30 0-30-30z"/><path d="M28 276h264" stroke="#fff"/><g class="face" transform="translate(40 98) scale(2)" stroke-width="3.6">${FACES[mood]}</g></svg><canvas aria-hidden="true"></canvas></div></div>`;
export const setMood = (root, mood, words) => {
  root.querySelector(".face").innerHTML = FACES[mood];
  root.querySelector(".says").textContent = words;
  const k = root.querySelector(".skull");
  k.classList.remove("wobble"); void k.offsetWidth; k.classList.add("wobble");
};
export const eyes = `<svg viewBox="28 34 64 32" aria-hidden="true" fill="none" stroke="${N}">${EYE(45)}${EYE(75)}</svg>`;
// Pip in the dark: only the eyes show, until the pointer lights up the rest.
export const torch = (ideas) => `<div class="torch" aria-hidden="true"><div class="in-dark">${body("open")}</div><div class="lit-up">${ideas.map((t, i) => `<p style="left:${[2, 44, 8, 55, 0, 62, 30, 4, 50, 34][i]}%;top:${[4, 9, 22, 27, 41, 46, 60, 76, 71, 88][i]}%;rotate:${[-4, 3, 2, -3, -2, 4, -5, 3, -2, 2][i]}deg">${t}</p>`).join("")}${body("open")}</div></div>`;
export const pip = (mood, words) => `<div class="pip">${body(mood)}<p class="says">${words}</p></div>`;

// One sticker per case, in case order.
const STICKERS = [
  ["#ffd45c", '<path d="M32 13q9 8 7 23H25q-2-15 7-23zM25 30l-6 9h7M39 30l6 9h-7" fill="#fff"/><circle cx="32" cy="26" r="3.5"/><path d="M29 41l3 9 3-9"/>'],
  ["#8fd3f4", '<rect x="17" y="23" width="30" height="23" rx="3" fill="#fff"/><path d="M28 23v-6h8v6M23 32h18M23 39h11"/>'],
  ["#b8e986", '<path d="M16 28h32l-4 19H20z" fill="#fff"/><path d="M22 28l7-12M42 28l-7-12M27 34v7M32 34v7M37 34v7"/>'],
  ["#ffab73", '<path d="M18 18h15l15 15-15 15-15-15z" fill="#fff"/><circle cx="25" cy="25" r="2.5"/><path d="M29 38l8-8"/>'],
  ["#c9b6ff", '<circle cx="32" cy="34" r="14" fill="#fff"/><path d="M32 26v8l5 4M19 21l5-5M45 21l-5-5M23 45l-3 4M41 45l3 4"/>'],
  ["#9be3d3", '<path d="M19 48V29q0-13 13-13t13 13v19l-5-4-4 4-4-4-4 4-4-4z" fill="#fff"/><path d="M27 29v2M37 29v2M29 37q3 3 6 0"/>'],
  ["#ff9fb0", '<path d="M22 15v20h20V15M22 35l-2 14M42 35l2 14M22 42h20" /><path d="M22 28h20v8H22z" fill="#fff"/>'],
  ["#ffe08a", '<path d="M23 15h18v11q0 10-9 10t-9-10z" fill="#fff"/><path d="M23 19h-6q0 9 7 10M41 19h6q0 9-7 10M32 36v8M24 48h16l-2-4H26z"/>'],
  ["#8fd3f4", '<rect x="14" y="19" width="36" height="22" rx="3" fill="#fff"/><path d="M32 19v22M20 26h4v9M38 26h6l-3 4q4 1 2 4t-5 1M24 41v8M40 41v8"/>'],
  ["#ffab73", '<path d="M14 20q18-8 36 0L32 51z" fill="#fff"/><path d="M17 26q15-6 30 0"/><circle cx="28" cy="31" r="2.6"/><circle cx="36" cy="32" r="2.6"/><circle cx="32" cy="40" r="2.6"/>'],
];
export const sticker = (i, earned) => `<svg class="sticker ${earned ? "earned" : ""}" viewBox="0 0 64 64" aria-hidden="true"><circle class="ring" cx="32" cy="32" r="30"/>${earned
  ? `<circle cx="32" cy="32" r="26" fill="${STICKERS[i][0]}"/><g fill="none" stroke="${N}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${STICKERS[i][1]}</g>` : ""}</svg>`;
export const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? "lit" : ""}"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>`).join("")}</span>`;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Pip's open eyes follow the pointer.
export function watchPointer() {
  if (calm()) return;
  let queued = false;
  addEventListener("pointermove", (e) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      document.querySelectorAll(".pupil").forEach((p) => {
        const r = p.ownerSVGElement.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .35);
        const far = Math.hypot(dx, dy) || 1, reach = Math.min(4, far / 30);
        p.setAttribute("transform", `translate(${(dx / far) * reach} ${(dy / far) * reach})`);
      });
    });
  }, { passive: true });
}

// Short synthesised notes. Off until someone turns sound on.
let audio;
const TUNES = { rub: "noise", tap: [[420, 0, .05]], ask: [[330, 0, .07], [440, .08, .09]], wrong: [[220, 0, .12], [175, .12, .18]], proven: [[392, 0, .1], [523, .1, .16]], solved: [[392, 0, .11], [494, .11, .11], [587, .22, .11], [784, .33, .3]] };
export function play(name, on) {
  if (!on) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    if (TUNES[name] === "noise") {
      const n = audio.sampleRate * .09, buffer = audio.createBuffer(1, n, audio.sampleRate), d = buffer.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
      const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      src.buffer = buffer; f.type = "bandpass"; f.frequency.value = 1500 + Math.random() * 900; g.gain.value = .16;
      src.connect(f).connect(g).connect(audio.destination); src.start();
      return;
    }
    for (const [pitch, at, length] of TUNES[name]) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = "triangle"; o.frequency.value = pitch;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + length);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
    }
  } catch { /* no audio here */ }
}
