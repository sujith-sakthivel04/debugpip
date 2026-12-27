// A case that plays itself, for anyone with a minute to spare. It presses the real buttons.
import { calm } from "./stage.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function tour({ $, done }) {
  const home = $("#work"), bar = document.createElement("div"), hand = document.createElement("div");
  bar.className = "tour-bar";
  bar.innerHTML = '<p role="status"></p><button>Stop</button>';
  hand.className = "tour-hand";
  hand.setAttribute("aria-hidden", "true");
  document.body.append(bar, hand);
  let stopped = false;
  const tidy = () => { stopped = true; bar.remove(); hand.remove(); };
  bar.querySelector("button").onclick = () => { tidy(); done(false); };
  // Leaving the page ends the tour.
  const alive = () => { if (stopped || !home.isConnected) { tidy(); throw new Error("tour over"); } };
  const pause = async (ms) => { for (let t = 0; t < ms; t += 100) { await wait(100); alive(); } };
  const say = (text) => { alive(); bar.querySelector("p").textContent = text; };
  const goTo = async (sel, block = "center") => {
    alive();
    const el = $(sel);
    el.scrollIntoView({ block, behavior: calm() ? "auto" : "smooth" });
    // Wait for the scrolling to settle, or the hand points at the wrong place.
    for (let last = null; ;) { await pause(200); const { top } = el.getBoundingClientRect(); if (top === last) break; last = top; }
    const r = el.getBoundingClientRect();
    hand.style.transform = `translate(${r.left + Math.min(r.width * .6, 170)}px, ${r.top + Math.min(r.height * .6, 60)}px)`;
    await pause(650);
    return el;
  };
  const press = async (sel) => {
    const el = await goTo(sel);
    hand.classList.add("down");
    await pause(200);
    hand.classList.remove("down");
    el.click();
    await pause(300);
  };
  const type = async (sel, text) => {
    const el = await goTo(sel);
    el.value = "";
    for (const ch of text) { el.value += ch; if (!calm()) { await wait(26); alive(); } }
    await pause(400);
  };
  try {
    say("Pip has one wrong belief about Python. Ten ideas could be the one.");
    await goTo(".skull"); await pause(2600);
    say("A weak experiment: Pip gets it right, so no idea is ruled out.");
    await press("#run"); await goTo("#line-up"); await pause(2600);
    say("A sharper one: give the list a second name, then change it.");
    await type("#code", "a = [1]\nb = a\nb.append(2)\nprint(a)");
    await press("#run");
    say("Nine ideas pop. Only one fits everything Pip has said.");
    await goTo(".skull"); await pause(2600);
    say("Real Python disagrees with Pip.");
    await press('[data-check="1"]'); await pause(1500);
    say("Now an accusation holds, because the evidence excludes everything else.");
    await press("input[value=copy_assign]"); await press("#diag button");
    say("Step inside Pip's head. Pip made a second list. Python only made a second name.");
    await press("#inside"); await press("[data-split]"); await goTo(".walk-minds"); await pause(3400);
    say("To change Pip's mind you need the real output and the reason, in your own words.");
    await type("#to", "[1, 2]");
    await type("#tr", "a and b are the same list, so changing one changes both");
    await press("#teach");
    say("The old belief gets rubbed out. The real rule is underneath.");
    await press("#rub-0-auto"); await goTo("#rub-0"); await pause(3000);
    say("Then you have to predict new code yourself. There's no answer to copy.");
    await goTo("#pa"); await pause(3000);
    tidy(); done(true);
  } catch (e) { if (e.message !== "tour over") { tidy(); throw e; } }
}
