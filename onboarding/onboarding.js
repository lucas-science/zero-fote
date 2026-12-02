const steps = [...document.querySelectorAll(".step")];
const dots = [...document.querySelectorAll(".progress li")];
const keyInput = document.getElementById("key");
const keybox = document.querySelector(".keybox");
const keymsg = document.getElementById("keymsg");
const toTry = document.getElementById("toTry");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let index = 0;

function go(to, instant) {
  if (to < 0 || to >= steps.length || to === index && !instant) return;
  const fwd = to > index;
  const from = steps[index];
  const next = steps[to];
  if (!instant && from !== next) {
    from.classList.remove("enter-fwd", "enter-back");
    from.classList.add(fwd ? "leave-fwd" : "leave-back");
    setTimeout(() => {
      from.hidden = true;
      from.classList.remove("leave-fwd", "leave-back");
    }, 190);
  } else if (from !== next) {
    from.hidden = true;
  }
  setTimeout(() => {
    next.hidden = false;
    next.classList.remove("enter-fwd", "enter-back");
    void next.offsetWidth;
    next.classList.add(fwd || instant ? "enter-fwd" : "enter-back");
    next.querySelector("input")?.focus();
  }, instant ? 0 : 180);
  index = to;
  dots.forEach((d, i) => {
    d.classList.toggle("on", i === to);
    d.classList.toggle("done", i < to);
  });
  history.replaceState(null, "", `?step=${next.dataset.step}`);
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-next], [data-back]");
  if (!t || t.disabled) return;
  go(index + (t.hasAttribute("data-next") ? 1 : -1));
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.isContentEditable) return;
  const btn = steps[index].querySelector("[data-next]");
  if (btn && !btn.disabled) {
    e.preventDefault();
    go(index + 1);
  }
});

const ERR = {
  "invalid-key": "Hmm, this key doesn't work. Check that it's complete.",
  timeout: "Groq is taking too long. Try again.",
  "rate-limit": "Too many attempts. Wait a few seconds.",
  network: "Can't reach Groq. Check your internet.",
  unknown: "Unexpected response from Groq. Try again."
};

let checkId = 0;
let debounce = 0;

function setKeyState(state, msg = "", cls = "") {
  keybox.dataset.state = state;
  keymsg.textContent = msg;
  keymsg.className = `keymsg ${cls}`;
  toTry.disabled = state !== "valid";
}

async function checkKey() {
  const key = keyInput.value.trim();
  const id = ++checkId;
  if (!key) return setKeyState("idle");
  if (key.length < 20) return setKeyState("idle", "This key looks incomplete.");
  setKeyState("checking", "Checking…");
  const res = await chrome.runtime.sendMessage({ type: "verify-key", key });
  if (id !== checkId) return;
  if (res.ok) {
    await chrome.storage.local.set({ groqKey: key });
    setKeyState("valid", "Key verified and saved!", "ok");
  } else {
    keybox.dataset.state = "idle";
    void keybox.offsetWidth;
    setKeyState("invalid", (ERR[res.error] || ERR.unknown) + (res.detail ? ` (${res.detail})` : ""), "err");
  }
}

keyInput.addEventListener("input", () => {
  clearTimeout(debounce);
  debounce = setTimeout(checkKey, 400);
});
keyInput.addEventListener("paste", () => {
  clearTimeout(debounce);
  setTimeout(checkKey, 0);
});

document.getElementById("paste").addEventListener("click", async () => {
  try {
    keyInput.value = (await navigator.clipboard.readText()).trim();
    checkKey();
  } catch {
    keyInput.focus();
    setKeyState("idle", "Press Ctrl+V in the field.");
  }
});

const eye = document.getElementById("eye");
eye.addEventListener("click", () => {
  const show = keyInput.type === "password";
  keyInput.type = show ? "text" : "password";
  eye.classList.toggle("on", show);
  eye.setAttribute("aria-label", show ? "Hide key" : "Show key");
});

const tryStep = document.querySelector('[data-step="try"]');
const demo = document.getElementById("demo");
demo.addEventListener("mouseup", () => tryStep.classList.add("used"));
demo.addEventListener("keyup", () => tryStep.classList.add("used"));

window.addEventListener("zerofote:replaced", () => {
  if (tryStep.hidden || tryStep.classList.contains("done")) return;
  tryStep.classList.add("done");
  confetti();
});

document.getElementById("finish").addEventListener("click", async () => {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id) chrome.tabs.remove(tab.id);
  else window.close();
});

function confetti() {
  if (reduced) return;
  const canvas = document.getElementById("confetti");
  const ctx = canvas.getContext("2d");
  const dpr = devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ["#FF8A3D", "#FF3D7F", "#FFC53D", "#5BE3A1", "#7B5CFF", "#FF5A1F"];
  const origin = demo.getBoundingClientRect();
  const parts = Array.from({ length: 140 }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const v = 7 + Math.random() * 9;
    return {
      x: origin.left + origin.width * (0.2 + Math.random() * 0.6),
      y: origin.top + 10,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      c: colors[(Math.random() * colors.length) | 0]
    };
  });
  const start = performance.now();
  const frame = (now) => {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t / 2200);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
      ctx.restore();
    }
    if (t < 2200) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(frame);
}

(async () => {
  const wanted = new URLSearchParams(location.search).get("step");
  const { groqKey } = await chrome.storage.local.get({ groqKey: "" });
  if (groqKey) setKeyState("valid", "A key is already saved. Paste a new one to replace it.", "ok");
  const i = steps.findIndex((s) => s.dataset.step === wanted);
  if (i > 0) go(i, true);
})();
