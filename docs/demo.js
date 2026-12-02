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
