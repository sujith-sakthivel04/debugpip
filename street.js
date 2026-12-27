// Pip's street: every case is a place, and scrolling walks Pip past them from morning to night.
import { body, eyes, stars } from "./art.js";
import { calm, scrolled } from "./stage.js";

const K = "#120c3a", P = "#ff8fb3", L = "#dcff3c", S = "#8fe3ff", O = "#ffa02e", V = "#4b43ff", W = "#ffffff", G = "#5ff0b0", R = "#ff6f59", Y = "#ffe45c";
const say = (x, y, size, text, fill = K, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`;
const poly = (points, fill, extra = "") => `<path d="M${points}Z" fill="${fill}" ${extra}/>`;
const ball = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;

// Cut-paper scenes, 480 wide, standing on a ground line at 420. Classes starting with a- move.
const SCENES = [
  // The countdown
  `${poly("96 420 108 372 372 366 388 420", K)}${poly("300 420 306 96 330 92 338 420", R)}${poly("300 150 250 158 252 172 302 168", R)}${poly("302 262 250 268 252 282 302 280", R)}
   <g class="a-launch">${poly("160 372 164 176 206 72 250 178 252 372", W)}${poly("164 178 206 72 250 178", P)}${poly("160 372 118 384 124 300 162 262", V)}${poly("252 372 292 382 288 300 251 262", V)}${ball(206, 226, 27, S)}${ball(206, 226, 15, K)}${poly("176 374 236 374 224 422 206 460 188 420", O, 'class="a-flame"')}</g>
   ${poly("26 420 30 250 132 244 136 420", K)}<g class="a-count">${say(82, 356, 96, "3", L)}${say(82, 356, 96, "2", L)}${say(82, 356, 96, "1", L)}</g>`,
  // The name badge
  `${poly("54 420 60 152 422 144 430 420", Y)}${poly("34 160 236 48 448 150", R)}${poly("196 420 198 300 286 296 290 420", K)}${poly("88 288 90 208 158 204 160 286", S)}${poly("322 282 324 202 392 198 396 280", S)}${ball(238, 112, 23, W)}<path d="M238 112V98M238 112h10" stroke="${K}" stroke-width="5"/>
   <g class="a-swing"><path d="M240 160L176 250M240 160L304 250" stroke="${V}" stroke-width="11"/>${poly("132 246 344 238 350 370 128 376", W)}${poly("132 246 344 238 345 276 131 282", V)}${say(238, 270, 26, "HELLO", W)}${say(238, 346, 58, "asha")}</g>`,
  // The two shopping lists
  `${poly("44 420 50 170 432 164 438 420", W)}${poly("28 176 48 92 432 84 456 170", P)}${[0, 1, 2].map((i) => poly(`${112 + i * 124} ${174 - i * 2} ${122 + i * 116} 90 ${180 + i * 116} 88 ${174 + i * 124} ${172 - i * 2}`, W)).join("")}
   ${[["72", V, 0], ["262", O, 190]].map(([, c, d]) => `<g transform="translate(${d} 0)"><path d="M88 306Q142 212 200 304" fill="none" stroke="${K}" stroke-width="11"/><g class="a-drop">${poly("112 306 114 240 142 238 146 306", R)}${ball(172, 280, 25, G)}</g>${poly("70 302 218 298 200 414 92 418", c)}<path d="M108 324l6 72M144 322v76M182 320l-8 74" stroke="${K}" stroke-width="7"/></g>`).join("")}`,
  // The discount
  `${poly("40 420 46 132 436 126 444 420", V)}${poly("70 392 74 194 412 188 416 390", S)}${poly("40 140 46 74 434 64 440 132", K)}${say(238, 122, 54, "SALE", L)}
   ${[[108, 10, P], [212, 20, L], [316, 30, O]].map(([x, n, c], i) => `<g class="a-tag" style="--d:${i * .12}s"><path d="M${x + 30} 190V236" stroke="${K}" stroke-width="6"/>${poly(`${x - 12} 262 ${x + 30} 232 ${x + 72} 260 ${x + 70} 340 ${x - 10} 342`, c)}${ball(x + 30, 256, 7, K)}${say(x + 30, 322, 44, n)}</g>`).join("")}`,
  // The weekend alarm
  `${poly("50 420 56 210 424 202 430 420", O)}${poly("26 216 240 84 456 206", V)}${poly("88 390 92 262 214 258 216 388", K)}${poly("100 380 102 336 206 330 206 380", P)}${ball(130, 328, 21, W)}
   <g class="a-zzz">${say(150, 300, 30, "z", L)}${say(176, 282, 38, "z", L)}</g><g class="a-ring">${poly("284 262 262 226 300 212 320 244", K)}${poly("382 262 404 226 366 212 348 244", K)}${ball(334, 318, 74, K)}${ball(334, 318, 59, W)}<path d="M334 318V280M334 318l25 15" stroke="${K}" stroke-width="11" stroke-linecap="round"/><path d="M290 376l-20 40M378 376l20 40" stroke="${K}" stroke-width="16"/></g>`,
  // The haunted basket
  `${poly("76 420 70 180 154 176 160 98 214 40 268 94 274 174 404 168 412 420", "#3b2f94")}${poly("112 300 114 226 164 222 164 298", Y)}${poly("300 296 302 220 350 216 352 294", Y)}${poly("194 168 214 120 236 166", Y)}
   <clipPath id="lid"><path d="M0 0H480V400H0Z"/></clipPath><g clip-path="url(#lid)"><g class="a-ghost">${`<path d="M188 408V286Q190 226 242 224Q296 226 296 286V408L268 386L242 408L214 386Z" fill="${W}"/>`}${ball(224, 282, 8, K)}${ball(262, 282, 8, K)}<path d="M230 308q13 13 26 0" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/></g></g>${poly("140 338 344 330 322 420 164 420", O)}<path d="M160 362l168-8M168 390l152-6" stroke="${K}" stroke-width="7"/>`,
  // The seating plan
  `${poly("30 420 34 392 448 386 452 420", K)}${[0, 1, 2].map((i) => `<g transform="translate(${i * 128} ${-i * 3})">${poly("60 396 58 224 82 222 84 306 148 302 152 394 134 394 130 330 80 334 80 396", [P, S, L][i])}${say(106, 382, 34, i, W)}</g>`).join("")}
   <g class="a-shift">${[0, 1].map((i) => `<g transform="translate(${i * 128} ${-i * 3})">${poly("88 304 92 226 142 222 148 300", [V, R][i])}${ball(117, 190, 31, "#ffd2a8")}${poly("86 184 92 154 126 146 150 174 144 184", K)}${ball(108, 194, 4, K)}${ball(127, 193, 4, K)}</g>`).join("")}</g>`,
  // The vanishing scores
  `${poly("66 420 72 322 188 318 190 420", S)}${poly("184 420 186 262 300 256 302 420", L)}${poly("296 420 298 350 410 344 416 420", P)}${say(128, 390, 56, 2)}${say(243, 350, 66, 1)}${say(354, 402, 48, 3)}
   <g class="a-poof">${poly("196 110 290 106 282 184 260 212 226 214 204 186", Y)}${poly("228 212 258 210 262 240 286 258 200 262 224 240", Y)}<path d="M200 128q-40-4-34 26t42 28M286 124q40-6 36 24t-42 30" fill="none" stroke="${O}" stroke-width="12"/>${poly("243 130 251 150 271 151 255 164 261 184 243 173 225 184 231 164 216 151 235 150", O)}</g>
   <g class="a-puff">${ball(212, 168, 26, W)}${ball(250, 140, 34, W)}${ball(284, 176, 28, W)}${ball(244, 200, 26, W)}</g>`,
  // The scoreboard
  `${poly("108 420 112 300 136 300 138 420", K)}${poly("338 420 340 296 364 296 368 420", K)}${poly("40 318 46 92 434 84 440 310", "#0b5a2e")}${poly("64 296 68 172 224 168 226 292", K)}${poly("250 290 252 166 412 162 414 288", K)}${say(240, 146, 44, "RUNS", W)}
   <g class="a-flip">${say(145, 276, 118, 2, L)}</g><g class="a-flip" style="--d:.18s">${say(332, 274, 118, 3, L)}</g>`,
  // The last pizza
  `${poly("52 420 58 330 430 324 434 420", R)}${poly("30 336 32 312 450 304 452 330", K)}${poly("84 312 88 74 106 72 108 312", V)}${poly("372 308 374 68 392 66 394 306", V)}${poly("40 104 76 26 408 20 444 98", Y)}${say(240, 82, 40, "PIZZA")}
   <g transform="translate(236 212)">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<g transform="rotate(${i * 360 / 7})"><g class="a-slice" style="--d:${i * .07}s"><path d="M0 -6L-34 -78Q0 -96 34 -78Z" fill="${O}"/><path d="M0 -6L-28 -68Q0 -80 28 -68Z" fill="${Y}"/>${ball(-7, -54, 7, R)}${ball(10, -42, 6, R)}</g></g>`).join("")}</g>`,
];
const HOUSE = `${poly("84 420 78 146 400 138 410 420", "#07041a")}${poly("52 154 240 16 430 142", "#07041a")}<svg x="140" y="196" width="200" height="100" viewBox="28 34 64 32">${eyes.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>`;
const SCHOOL = `${poly("38 420 44 80 440 72 446 420", "#0b5a2e")}${poly("56 402 62 98 422 90 428 402", "#0f7a40")}${say(240, 176, 46, "print(home)", W, 'font-family="JetBrains Mono"')}
  <g class="a-xray"><path d="M150 270l34 36 70-82" fill="none" stroke="${L}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></g>${[P, S, O, Y].map((c, i) => `<g class="a-hop" style="--d:${i * .09}s">${ball(286 + (i % 2) * 62, 252 + (i >> 1) * 62, 26, c)}${say(286 + (i % 2) * 62, 264 + (i >> 1) * 62, 34, "?")}</g>`).join("")}`;

const scene = (art) => `<svg class="scene" viewBox="0 0 480 420" aria-hidden="true">${art}</svg>`;
// The same place, for the top of its own case page.
export const place = (i) => scene(SCENES[i] ?? HOUSE).replace(/lid/g, "lid-top");
export const streetHtml = (cases, solved, starsFor, note) => `<section class="street" id="street" aria-label="The ten cases">
  <div class="strip"><div class="sky" aria-hidden="true"><i class="sun"></i>${[4, 30, 58, 82, 110].map((x, i) => `<i class="cloud" style="left:${x}%;top:${[16, 9, 20, 7, 15][i]}%"></i>`).join("")}</div><div class="hills" aria-hidden="true"></div>
    <ol class="road"><li class="stop first"><h2 class="big">Pip's street</h2><p class="lead">Ten places, ten wrong ideas. Each one is a case.</p><p class="lead">${note}</p></li>
    ${cases.map((c, i) => `<li class="stop"><a href="#case-${i}">${scene(SCENES[i])}<span class="sign"><strong>${c.title}</strong><span>${c.intro}</span>${solved[i] ? `<em>Solved</em>${stars(starsFor(solved[i]))}` : ""}</span></a></li>`).join("")}
    <li class="stop"><a href="#mystery">${scene(HOUSE)}<span class="sign"><strong>Who's there?</strong><span>Mystery Pip. A new hidden belief every day, and six programs to find it.</span></span></a></li>
    <li class="stop"><a href="#xray">${scene(SCHOOL)}<span class="sign"><strong>Right answer, wrong idea</strong><span>For teachers. See which wrong beliefs your quiz question lets through.</span></span></a></li></ol>
    <div class="walker" aria-hidden="true">${body("sure")}</div>
    <nav class="map" aria-label="Places on the street">${cases.map((c, i) => `<button data-to="${i + 1}" class="${solved[i] ? "solved" : ""}" aria-label="Walk to ${c.title}">${i + 1}</button>`).join("")}</nav></div></section>`;

// Morning, midday, evening, night.
const SKY = [[0, 255, 157, 189], [.2, 143, 227, 255], [.48, 220, 255, 60], [.64, 255, 228, 92], [.76, 255, 160, 46], [.86, 255, 143, 179], [.94, 75, 67, 255], [1, 15, 9, 48]];
const sky = (p) => {
  const i = Math.max(1, SKY.findIndex((s) => s[0] >= p)), a = SKY[i - 1], b = SKY[i], t = (p - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * t))})`;
};

export function street(root) {
  const strip = root.querySelector(".strip"), road = root.querySelector(".road"), walker = root.querySelector(".walker"), hills = root.querySelector(".hills"), clouds = root.querySelector(".sky"), stops = [...road.children], marks = [...root.querySelectorAll("[data-to]")];
  const bar = document.querySelector(".top");
  let far = 0, last = 0, rest;
  const still = calm();
  root.classList.toggle("still", still); // No motion: an ordinary strip that scrolls sideways.
  const middle = (el) => el.offsetLeft + el.offsetWidth / 2;
  const size = () => { const end = stops[stops.length - 1]; far = Math.max(1, end.offsetLeft + end.offsetWidth + 40 - strip.clientWidth); if (!still) root.style.height = `${far + innerHeight}px`; };
  const paint = (p) => {
    const x = p * far, feet = x + strip.clientWidth * (strip.clientWidth < 700 ? .2 : .3);
    strip.style.backgroundColor = sky(p);
    // The bar at the top belongs to the street while Pip is on it.
    const r = root.getBoundingClientRect(), here = r.top < 70 && r.bottom > 70;
    bar.style.background = here ? sky(p) : "";
    bar.style.color = here && p < .9 ? "#120c3a" : "";
    strip.classList.toggle("evening", p > .9);
    if (!still) {
      road.style.transform = `translateX(${-x}px)`;
      hills.style.backgroundPositionX = `${-x * .4}px`;
      clouds.style.transform = `translateX(${-x * .12}px)`;
      if (Math.abs(x - last) > .5) {
        walker.classList.add("walking");
        walker.classList.toggle("back", x < last);
        clearTimeout(rest); rest = setTimeout(() => walker.classList.remove("walking"), 160);
      }
    }
    last = x;
    const focus = x + strip.clientWidth / 2;
    let best = 0;
    stops.forEach((s, i) => { s.classList.toggle("near", s.offsetLeft < feet + strip.clientWidth * .5 && s.offsetLeft + s.offsetWidth > feet); if (Math.abs(middle(s) - focus) < Math.abs(middle(stops[best]) - focus)) best = i; });
    marks.forEach((m) => (Number(m.dataset.to) === best ? m.setAttribute("aria-current", "true") : m.removeAttribute("aria-current")));
  };
  const to = (i) => {
    const x = Math.max(0, Math.min(far, middle(stops[i]) - strip.clientWidth / 2));
    if (still) strip.scrollLeft = x; else scrollTo({ top: root.offsetTop + x, behavior: "smooth" });
  };
  size();
  if (still) { strip.addEventListener("scroll", () => paint(strip.scrollLeft / far)); paint(0); } else scrolled(root, paint);
  new ResizeObserver((_, o) => { if (!root.isConnected) o.disconnect(); else size(); }).observe(road);
  marks.forEach((m) => { m.onclick = () => to(Number(m.dataset.to)); });
  // Tabbing to a place walks Pip there, since the page can't scroll sideways by itself.
  road.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { strip.scrollLeft = still ? strip.scrollLeft : 0; to(stops.indexOf(e.target.closest("li"))); } });
}
