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
// Real Python: a snake that has read the manual. Always right, never impressed.
export const snake = `<svg class="snake" viewBox="0 0 360 230" aria-hidden="true"><path class="tongue" d="M44 128Q26 140 14 130M26 136Q18 146 8 148" fill="none" stroke="#ff6f59" stroke-width="7" stroke-linecap="round"/>
  <path d="M372 196C292 232 286 96 196 122" fill="none" stroke="#4b43ff" stroke-width="78"/><path d="M372 214C300 238 276 128 206 142" fill="none" stroke="#ffe45c" stroke-width="22" stroke-dasharray="17 9"/>
  <path d="M40 116L62 70L128 44L206 58L238 108L218 158L142 176L66 158Z" fill="#4b43ff"/><path d="M42 130L124 138L222 128L216 160L142 178L66 160Z" fill="#ffe45c"/><path d="M42 129L124 137L222 126" fill="none" stroke="#120c3a" stroke-width="6"/>
  <g class="eye"><circle cx="98" cy="92" r="23" fill="#fff"/><circle cx="166" cy="88" r="23" fill="#fff"/><circle class="pupil" cx="96" cy="98" r="9" fill="#120c3a"/><circle class="pupil" cx="164" cy="94" r="9" fill="#120c3a"/></g>
  <path class="lids" d="M72 88L74 66L124 64L122 86ZM140 84L142 60L192 62L192 80Z" fill="#372fd6"/><path d="M74 90a24 24 0 1 0 48 0M142 86a24 24 0 1 0 48 0M122 90q10-8 20-2M190 84l26-8M74 88H122M142 84H190" fill="none" stroke="#120c3a" stroke-width="6"/><circle cx="54" cy="112" r="4" fill="#120c3a"/></svg>`;

// A dark attic. The torch shows a drawn room, with Pip hiding behind the furniture.
const NOTES = ["b = a is a copy", "range(1, 5) has a 5", "10 / 4 is 2", "a[1] is first", '"2" + "3" makes 5', "a.sort() gives a list"];
const hider = (inside) => `<g class="hider"><g class="duck">${inside}</g></g>`;
const PIP_UP = body("open").replace(/^<svg[^>]*>|<\/svg>$/g, "");
export const attic = `<div class="attic" aria-hidden="true">
  <svg class="unlit" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice">${hider(`<g class="only-eyes" fill="none" stroke="${N}" stroke-width="4">${EYE(45)}${EYE(75)}</g>`)}</svg>
  <div class="lit"><svg viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice">
    <path d="M-900 0H1800V560H-900Z" fill="#3a2f9e"/><path d="M-900 560H1800V700H-900Z" fill="#2a2080"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => `<path d="M${k * 90 - 90} 0V560" stroke="#332890" stroke-width="5"/>`).join("")}
    <path d="M664 40L842 34L848 214L668 218Z" fill="#8fe3ff"/><circle cx="780" cy="100" r="34" fill="#fff"/><path d="M754 36V216M664 128L846 124" stroke="#120c3a" stroke-width="10"/>
    ${NOTES.map((t, k) => { const x = [66, 270, 470, 90, 300, 486][k], y = [54, 40, 66, 176, 168, 188][k]; return `<g transform="rotate(${[-4, 3, -2, 2, -3, 4][k]} ${x + 85} ${y + 40})"><path d="M${x} ${y}L${x + 168} ${y - 4}L${x + 172} ${y + 82}L${x + 4} ${y + 86}Z" fill="${["#ffe45c", "#ff8fb3", "#5ff0b0", "#8fe3ff", "#ffffff", "#ffa02e"][k]}"/><circle cx="${x + 86}" cy="${y + 9}" r="7" fill="#ff6f59"/><text x="${x + 86}" y="${y + 54}">${t.replace(/"/g, "&quot;")}</text></g>`; }).join("")}
    ${hider(`<g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${PIP_UP}</g>`)}
    <path d="M70 640L78 470L296 462L302 640Z" fill="#ffa02e"/><path d="M74 520L298 514M72 580L300 576M186 466V640" stroke="#120c3a" stroke-width="8"/>
    <path d="M356 640L364 480L548 474L554 640Z" fill="#ff6f59"/><path d="M344 486L352 448L560 440L566 478Z" fill="#ff8fb3"/><circle cx="456" cy="556" r="17" fill="#ffe45c"/>
    <path d="M620 640L616 460L846 452L852 640Z" fill="#5ff0b0"/><path d="M640 482L828 476V530L642 534ZM642 552L828 548L830 604L644 606Z" fill="#0b5a2e"/><path d="M660 482l4 50M690 480l-2 52M720 480l6 50M690 552l-6 52M740 550l4 54M776 548l-4 54" stroke="#ffe45c" stroke-width="16"/>
  </svg></div></div>`;
// Shown while Python downloads, if someone opens a case that quickly.
export const sleeper = `<div class="sleeper"><p class="zz">z</p><p class="zz">z</p><p class="zz">z</p>${body("sure")}</div>`;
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
