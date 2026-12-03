const $ = (id) => document.getElementById(id);
const input = $("input");
const result = $("result");
const meta = $("meta");
const go = $("go");
const edit = $("edit");

const ERR = {
  "no-key": "Your Groq key is missing.",
  "invalid-key": "Your key no longer works. Change it in Settings.",
  "rate-limit": "Easy there 🐢 Try again in a moment.",
  network: "No connection. Check your internet.",
  timeout: "Groq isn't responding. Try again.",
  "too-long": "A bit long! 4,000 characters max.",
  unknown: "Oops, something broke. Try again."
};

const META_IDLE = meta.innerHTML;
let corrected = "";
let busy = false;

function openOnboarding(step) {
  chrome.runtime.sendMessage({ type: "open-onboarding", step });
  window.close();
}

function setMode(mode) {
  const showResult = mode !== "edit";
  input.hidden = showResult;
  result.hidden = !showResult;
  edit.hidden = mode !== "result";
  if (mode === "edit") {
    meta.innerHTML = META_IDLE;
    go.classList.remove("done", "copy");
    go.querySelector("span").textContent = "Correct";
    input.focus();
  }
}

async function run() {
  const text = input.value;
  if (busy || text.trim().length < 2) return input.focus();
  busy = true;
  setMode("loading");
  result.className = "result loading";
  result.textContent = text;
  meta.textContent = "Correcting…";
  go.disabled = true;
  const res = await chrome.runtime.sendMessage({ type: "correct", text }).catch(() => null);
  busy = false;
  go.disabled = false;
  result.className = "result";
  edit.hidden = false;

  if (!res || !res.ok) {
    const code = res?.error || "unknown";
    if (code === "no-key" || code === "invalid-key") return openOnboarding(code === "no-key" ? "welcome" : "key");
    result.replaceChildren(Object.assign(document.createElement("span"), { className: "err", textContent: (ERR[code] || ERR.unknown) + (res?.detail ? ` (${res.detail})` : "") }));
    meta.textContent = "";
    go.querySelector("span").textContent = "Retry";
    corrected = "";
    return;
  }

  corrected = res.corrected;
  result.replaceChildren();
  if (res.count === 0) {
    result.textContent = text;
    meta.innerHTML = "<b>Spotless</b>, zero mistakes ✨";
  } else {
    let i = 0;
    for (const op of ZFDiff.diff(text, corrected)) {
      if (op.type === "eq") result.append(op.text);
      else {
        const s = document.createElement("span");
        s.className = op.type;
        s.textContent = op.text;
        if (op.type === "ins") s.style.setProperty("--i", i++);
        result.append(s);
      }
    }
    meta.innerHTML = `<b>${res.count}</b> mistake${res.count > 1 ? "s" : ""} 🪄`;
    refreshStats();
  }
  setMode("result");
  go.classList.add("copy");
  go.querySelector("span").textContent = "Copy";
}

go.addEventListener("click", async () => {
  if (!result.hidden && corrected) {
    await navigator.clipboard.writeText(corrected);
    go.classList.add("done");
    go.querySelector("span").textContent = "Copied!";
    setTimeout(() => window.close(), 700);
    return;
  }
  run();
});
edit.addEventListener("click", () => {
  if (corrected) input.value = corrected;
  corrected = "";
  setMode("edit");
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    run();
  }
});

$("openSetup").addEventListener("click", () => openOnboarding("welcome"));
$("changeKey").addEventListener("click", () => openOnboarding("key"));
$("shortcuts").addEventListener("click", () => chrome.tabs.create({ url: "chrome://extensions/shortcuts" }));

function bindSeg(id, key, onChange) {
  const seg = $(id);
  const set = (v) => {
    for (const b of seg.querySelectorAll("button")) b.setAttribute("aria-checked", String(b.dataset.v === v));
    onChange?.(v);
  };
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    set(b.dataset.v);
    chrome.storage.local.set({ [key]: b.dataset.v });
  });
  return set;
}

const setModel = bindSeg("model", "model", (v) => {
  $("modelHint").textContent = v.includes("120b") ? "Sharper, a bit slower" : "Quicker, a bit less sharp";
});
const setTheme = bindSeg("theme", "theme");

const rewrite = $("rewriteStyle");
function setRewrite(v) {
  rewrite.value = rewrite.querySelector(`option[value="${v}"]`) ? v : "ask";
  $("rewriteHint").textContent = rewrite.value === "ask" ? "Pick a tone each time" : "Used on spotless text";
}
rewrite.addEventListener("change", () => {
  setRewrite(rewrite.value);
  chrome.storage.local.set({ rewriteStyle: rewrite.value });
});

$("pill").addEventListener("change", (e) => chrome.storage.local.set({ pillEnabled: e.target.checked }));

async function refreshStats() {
  const { fixesTotal } = await chrome.storage.local.get({ fixesTotal: 0 });
  $("foot").innerHTML = fixesTotal
    ? `🪄 <b>${fixesTotal.toLocaleString("en-US")}</b> mistake${fixesTotal > 1 ? "s" : ""} fixed so far`
    : "Select text on any site ✦";
}

(async () => {
  const s = await chrome.storage.local.get({ groqKey: "", model: "openai/gpt-oss-120b", theme: "auto", pillEnabled: true, rewriteStyle: "ask" });
  $("pill").checked = s.pillEnabled;
  setRewrite(s.rewriteStyle);
  setModel(s.model);
  setTheme(s.theme);
  if (!s.groqKey) {
    $("setup").hidden = false;
    $("editor").hidden = true;
    const st = $("status");
    st.classList.add("warn");
    st.querySelector("span").textContent = "Key missing";
  } else {
    input.focus();
  }
  const cmds = await chrome.commands.getAll();
  const c = cmds.find((x) => x.name === "correct-selection");
  $("kbd").textContent = c?.shortcut || "not set";
  refreshStats();
})();
