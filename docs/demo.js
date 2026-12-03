const $ = (id) => document.getElementById(id);
const demo = $("demo");
const parts = [["I wanted to let you "], ["no", "know"], [" that the reports "], ["is redy", "are ready"], [" for the meeting."]];
const before = parts.map((p) => p[0]).join("");
const after = parts.map((p) => p[1] || p[0]).join("");

for (const [a, b] of parts) {
  if (!b) $("diff").append(a);
  else {
    const del = document.createElement("del");
    const ins = document.createElement("ins");
    del.textContent = a;
    ins.textContent = b;
    $("diff").append(del, " ", ins);
  }
}
$("meta").textContent = "3 mistakes gone 🪄";

function setText(t) {
  const s = document.createElement("span");
  s.textContent = t;
  $("text").replaceChildren(s);
}

function start() {
  demo.dataset.state = "idle";
  setText(before);
  setTimeout(() => (demo.dataset.state = "selected"), 900);
}

$("pill").addEventListener("click", () => (demo.dataset.state = "open"));
$("replace").addEventListener("click", () => {
  setText(after);
  demo.dataset.state = "done";
});
$("replay").addEventListener("click", start);
start();

const TONE_ORIGINAL = "Hi Sarah,\n\nI just wanted to reach out to let you know that, after going over everything with the team, we should most likely be able to send you the final version of the report by Thursday afternoon.\n\nBest regards,\nTom";
const TONES = {
  pro: {
    Direct: "Hi Sarah,\n\nThe final report will be ready Thursday afternoon, unless something unexpected comes up.\n\nBest regards,\nTom",
    Structured: "Hi Sarah,\n\nQuick update on the report:\n- Reviewed with the team\n- Final version: Thursday afternoon\n\nBest regards,\nTom",
    Short: "Hi Sarah,\n\nYou'll get the final report Thursday afternoon.\n\nBest regards,\nTom"
  },
  friendly: {
    Warm: "Hi Sarah,\n\nGood news: the team went through everything, so the final report should be with you Thursday afternoon.\n\nTalk soon,\nTom",
    Casual: "Hi Sarah,\n\nThe team went over everything, the final report should land Thursday afternoon 🙂\n\nCheers,\nTom",
    Chat: "Hi Sarah,\n\nThe team reviewed everything, so you'll have the final report Thursday afternoon. Ping me if anything changes on your side.\n\nThanks,\nTom"
  }
};

const toneText = $("toneText");
const chips = $("chips");
const segButtons = document.querySelectorAll(".seg button");

function showTone(text) {
  if (toneText.textContent === text) return;
  toneText.classList.add("swap");
  setTimeout(() => {
    toneText.textContent = text;
    toneText.classList.remove("swap");
  }, 180);
}

function pickTone(tone, style) {
  segButtons.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.tone === tone)));
  chips.replaceChildren();
  if (!tone) {
    chips.innerHTML = '<span class="hint">Pick a tone to try its styles</span>';
    return showTone(TONE_ORIGINAL);
  }
  const styles = TONES[tone];
  style = style || Object.keys(styles)[0];
  for (const name of Object.keys(styles)) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(name === style));
    b.addEventListener("click", () => pickTone(tone, name));
    chips.append(b);
  }
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "reset";
  reset.textContent = "↺ Original";
  reset.addEventListener("click", () => pickTone(null));
  chips.append(reset);
  showTone(styles[style]);
}

segButtons.forEach((b) => b.addEventListener("click", () => pickTone(b.dataset.tone)));
toneText.textContent = TONE_ORIGINAL;
