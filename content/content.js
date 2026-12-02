(() => {
  if (window.__zeroFote) return;
  window.__zeroFote = true;

  const ICONS = {
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5c.5 4.9 2.2 9 10.5 10.5-8.3 1.5-10 5.6-10.5 10.5C11.5 17.6 9.8 13.5 1.5 12 9.8 10.5 11.5 6.4 12 1.5z"/></svg>',
    close: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="2"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>',
    check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>'
  };

  const ERRORS = {
    "no-key": { emoji: "🔑", title: "Your Groq key is missing", text: "It takes 2 minutes to create one.", action: "Set up", onboarding: "welcome" },
    "invalid-key": { emoji: "🔑", title: "Your key no longer works", text: "It may have been deleted or pasted incorrectly.", action: "Update", onboarding: "key" },
    "rate-limit": { emoji: "🐢", title: "Easy there!", text: "Too many requests. Try again in a moment.", action: "Retry" },
    network: { emoji: "📡", title: "No connection", text: "Check your internet and try again.", action: "Retry" },
    timeout: { emoji: "⏳", title: "Groq is a bit slow", text: "The server isn't responding. Try again.", action: "Retry" },
    "too-long": { emoji: "📏", title: "A bit long!", text: "4,000 characters max per correction." },
    context: { emoji: "🔄", title: "Extension updated", text: "Reload the page to continue." },
    unknown: { emoji: "😵‍💫", title: "Oops, something broke", text: "Something went wrong. Try again.", action: "Retry" }
  };

  const FIELD_TYPES = new Set(["text", "search", "email", "url", "tel", ""]);
  const MAX_CHARS = 4000;

  let settings = { pillEnabled: true, theme: "auto" };
  let host, root, wrap, pill, card;
  let pillCtx = null;
  let pointer = null;
  let showTimer = 0;
  let reqId = 0;
  let closeTimer = 0;
  let cardApi = null;

  const darkQuery = matchMedia("(prefers-color-scheme: dark)");

  try {
    chrome.storage.local.get({ pillEnabled: true, theme: "auto" }).then((s) => {
      settings = s;
      applyTheme();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const k in changes) settings[k] = changes[k].newValue;
      applyTheme();
      if (!settings.pillEnabled) hidePill();
    });
  } catch {}
  darkQuery.addEventListener("change", applyTheme);

  function applyTheme() {
    if (!wrap) return;
    const dark = settings.theme === "dark" || (settings.theme !== "light" && darkQuery.matches);
    wrap.classList.toggle("dark", dark);
  }

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement("zero-fote");
    host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;";
    root = host.attachShadow({ mode: "closed" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(globalThis.ZF_STYLES);
    root.adoptedStyleSheets = [sheet];
    wrap = document.createElement("div");
    wrap.className = "zf";
    root.append(wrap);
    (document.body || document.documentElement).append(host);
    applyTheme();
  }

  const isOurs = (e) => host && e.composedPath().includes(host);

  function deepActive() {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el;
  }

  function isTextField(el) {
    if (!el) return false;
    if (el.tagName === "TEXTAREA") return true;
    return el.tagName === "INPUT" && FIELD_TYPES.has((el.getAttribute("type") || "").toLowerCase());
  }

  function editableRoot(node) {
    let el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el || !el.isContentEditable) return null;
    while (el.parentElement && el.parentElement.isContentEditable) el = el.parentElement;
    return el;
  }

  function getContext() {
    const active = deepActive();
    if (isTextField(active)) {
      const start = active.selectionStart;
      const end = active.selectionEnd;
      if (start == null || end <= start) return null;
      const text = active.value.slice(start, end);
      if (text.trim().length < 2) return null;
      const r = active.getBoundingClientRect();
      return {
        text,
        kind: "field",
        el: active,
        start,
        end,
        editable: !active.readOnly && !active.disabled,
        anchor: pointer || { x: r.left + 12, y: r.bottom }
      };
    }
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const text = sel.toString();
    if (text.trim().length < 2) return null;
    const range = sel.getRangeAt(0).cloneRange();
    if (host && host.contains(range.commonAncestorContainer)) return null;
    const rects = range.getClientRects();
    const last = rects[rects.length - 1] || range.getBoundingClientRect();
    const editable = editableRoot(range.commonAncestorContainer);
    return {
      text,
      kind: "range",
      range,
      editable,
      anchor: { x: last.right, y: last.bottom }
    };
  }

  function schedule() {
    clearTimeout(showTimer);
    showTimer = setTimeout(() => {
      if (!settings.pillEnabled || card) return;
      const ctx = getContext();
      if (ctx) showPill(ctx);
      else hidePill();
    }, 160);
  }

  function showPill(ctx) {
    ensureHost();
    hidePill(true);
    pillCtx = ctx;
    pill = document.createElement("button");
    pill.className = "pill";
    pill.type = "button";
    pill.setAttribute("aria-label", "Correct the selected text");
    pill.innerHTML = `${ICONS.spark}<span>Correct</span>`;
    wrap.append(pill);
    const w = pill.offsetWidth;
    const x = Math.min(Math.max(8, ctx.anchor.x - 12), innerWidth - w - 8);
    let y = ctx.anchor.y + 8;
    if (y + 40 > innerHeight) y = ctx.anchor.y - 52;
    pill.style.left = `${x}px`;
    pill.style.top = `${Math.max(8, y)}px`;
    pill.addEventListener("pointerdown", (e) => e.preventDefault());
    pill.addEventListener("click", () => {
      const r = pill.getBoundingClientRect();
      openCard(pillCtx, { x: r.left, y: r.top });
    });
  }

  function hidePill(instant) {
    if (!pill) return;
    const el = pill;
    pill = null;
    if (instant) return el.remove();
    el.classList.add("out");
    setTimeout(() => el.remove(), 150);
  }

  function closeCard(instant) {
    clearTimeout(closeTimer);
    reqId++;
    cardApi = null;
    if (!card) return;
    const el = card;
    card = null;
    if (instant) return el.remove();
    el.classList.add("out");
    setTimeout(() => el.remove(), 170);
  }

  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function button(label, cls, icon, onClick) {
    const b = el("button", `btn ${cls}`);
    b.type = "button";
    b.innerHTML = `${icon || ""}<span></span>`;
    b.querySelector("span").textContent = label;
    b.addEventListener("pointerdown", (e) => e.preventDefault());
    b.addEventListener("click", onClick);
    return b;
  }

  function openCard(ctx, at) {
    ensureHost();
    hidePill(true);
    closeCard(true);

    card = el("div", "card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Zéro Fôte correction");
    const head = el("div", "head", `<span class="logo">${ICONS.spark}</span><span class="brand">Zéro Fôte</span>`);
    const close = el("button", "close", ICONS.close);
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.addEventListener("pointerdown", (e) => e.preventDefault());
    close.addEventListener("click", () => closeCard());
    head.append(close);
    const body = el("div");
    body.setAttribute("aria-live", "polite");
    card.append(head, body);
    wrap.append(card);

    const width = card.offsetWidth;
    const x = Math.min(Math.max(12, at.x), innerWidth - width - 12);
    const below = at.y < innerHeight * 0.6;
    card.style.left = `${x}px`;
    if (below) card.style.top = `${Math.max(12, at.y)}px`;
    else card.style.bottom = `${Math.max(12, innerHeight - at.y - 32)}px`;
    card.style.transformOrigin = `${Math.max(16, at.x - x + 16)}px ${below ? "0" : "100%"}`;
    card.style.maxHeight = `${below ? innerHeight - at.y - 16 : at.y + 16}px`;

    const thisCard = card;
    const isCurrent = () => card === thisCard;

    const setFoot = (meta, buttons = []) => {
      const foot = el("div", "foot");
      const m = el("div", "meta");
      if (typeof meta === "string") m.innerHTML = meta;
      else if (meta) m.append(meta);
      foot.append(m, ...buttons);
      return foot;
    };

    const showLoading = () => {
      body.replaceChildren();
      const t = el("div", "text loading");
      t.textContent = ctx.text.trim();
      body.append(t, setFoot('Correcting<span class="dots"><span></span><span></span><span></span></span>'));
    };

    const showError = (code, detail) => {
      const info = ERRORS[code] || ERRORS.unknown;
      body.replaceChildren();
      const s = el("div", "state");
      const emoji = el("div", "emoji");
      emoji.textContent = info.emoji;
      const txt = el("div");
      const h = el("h3");
      h.textContent = info.title;
      const p = el("p");
      p.textContent = detail ? `${info.text} (${detail})` : info.text;
      txt.append(h, p);
      if (info.action) {
        txt.append(
          button(info.action, "primary", "", () => {
            if (info.onboarding) {
              chrome.runtime.sendMessage({ type: "open-onboarding", step: info.onboarding });
              closeCard();
            } else run();
          })
        );
      }
      s.append(emoji, txt);
      body.append(s);
    };

    const showPerfect = () => {
      body.replaceChildren();
      const s = el("div", "state");
      s.innerHTML = '<div class="emoji">✨</div><div><h3>Spotless, zero mistakes</h3><p>Your text is already perfect.</p></div>';
      body.append(s);
      closeTimer = setTimeout(() => isCurrent() && closeCard(), 1800);
    };

    const showResult = (corrected, count) => {
      body.replaceChildren();
      const t = el("div", "text");
      const ops = globalThis.ZFDiff.diff(ctx.text, corrected);
      let i = 0;
      ops.forEach((op, idx) => {
        let piece = op.text;
        if (idx === 0) piece = piece.replace(/^\s+/, "");
        if (idx === ops.length - 1) piece = piece.replace(/\s+$/, "");
        if (!piece) return;
        if (op.type === "eq") t.append(document.createTextNode(piece));
        else {
          const s = el("span", op.type);
          s.textContent = piece;
          if (op.type === "ins") s.style.setProperty("--i", i++);
          t.append(s);
        }
      });

      const meta = el("span");
      meta.innerHTML = count === 1 ? "<b>1</b> mistake gone 🪄" : `<b>${count}</b> mistakes gone 🪄`;

      const copyBtn = button("Copy", ctx.editable ? "ghost" : "primary", ICONS.copy, async () => {
        await copyText(corrected);
        copyBtn.classList.add("done");
        copyBtn.innerHTML = `${ICONS.check}<span>Copied</span>`;
        setTimeout(() => isCurrent() && closeCard(), 900);
      });
      const buttons = [copyBtn];
      let replaceBtn = null;
      if (ctx.editable) {
        replaceBtn = button("Replace", "primary", ICONS.check, () => {
          replace(ctx, corrected);
          replaceBtn.classList.add("done");
          replaceBtn.querySelector("span").textContent = "Replaced";
          window.dispatchEvent(new CustomEvent("zerofote:replaced"));
          setTimeout(() => isCurrent() && closeCard(), 700);
        });
        buttons.push(replaceBtn);
      }
      body.append(t, setFoot(meta, buttons));
      cardApi = { enter: () => (replaceBtn || copyBtn).click() };
    };

    const run = async () => {
      const id = ++reqId;
      cardApi = null;
      if (ctx.text.length > MAX_CHARS) return showError("too-long");
      showLoading();
      let res;
      try {
        res = await chrome.runtime.sendMessage({ type: "correct", text: ctx.text });
      } catch {
        res = { ok: false, error: "context" };
      }
      if (id !== reqId || !isCurrent()) return;
      if (!res || !res.ok) return showError(res?.error, res?.detail);
      if (res.count === 0) showPerfect();
      else showResult(res.corrected, res.count);
    };

    if (ctx.hint) {
      const h = el("div", "hint");
      h.textContent = "Select some text first, then try again.";
      body.append(h);
      closeTimer = setTimeout(() => isCurrent() && closeCard(), 2200);
      return;
    }
    run();
  }

  function replace(ctx, text) {
    if (ctx.kind === "field") {
      const f = ctx.el;
      f.focus();
      f.setSelectionRange(ctx.start, ctx.end);
      const ok = document.execCommand("insertText", false, text);
      if (!ok || f.value.slice(ctx.start, ctx.start + text.length) !== text) {
        f.setRangeText(text, ctx.start, ctx.end, "end");
        f.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return;
    }
    if (ctx.kind === "range" && ctx.editable) {
      ctx.editable.focus();
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(ctx.range);
      const ok = document.execCommand("insertText", false, text);
      if (!ok) {
        ctx.range.deleteContents();
        ctx.range.insertNode(document.createTextNode(text));
        ctx.editable.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;";
      root.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  }

  document.addEventListener(
    "mouseup",
    (e) => {
      if (isOurs(e)) return;
      pointer = { x: e.clientX, y: e.clientY };
      schedule();
    },
    true
  );

  document.addEventListener(
    "keyup",
    (e) => {
      if (isOurs(e)) return;
      if (e.shiftKey || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a")) {
        pointer = null;
        schedule();
      }
    },
    true
  );

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (isOurs(e)) return;
      clearTimeout(showTimer);
      hidePill();
      if (card) closeCard();
    },
    true
  );

  document.addEventListener(
    "keydown",
    (e) => {
      if (!card) {
        if (pill && e.key === "Escape") hidePill();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeCard();
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (cardApi) cardApi.enter();
      } else if (!["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) {
        closeCard();
      }
    },
    true
  );

  addEventListener("scroll", () => hidePill(), { capture: true, passive: true });
  addEventListener("resize", () => hidePill(), { passive: true });

  function triggerFromBackground(text) {
    let ctx = getContext();
    if (!ctx && text) {
      ctx = { text, kind: "plain", editable: null, anchor: { x: innerWidth / 2 - 192, y: 80 } };
    }
    if (!ctx) {
      if (window !== top || !document.hasFocus()) return;
      ctx = { hint: true, text: "", anchor: { x: innerWidth / 2 - 192, y: 80 } };
    }
    openCard(ctx, { x: ctx.anchor.x - 12, y: ctx.anchor.y + 8 });
  }

  try {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.type === "trigger") triggerFromBackground(msg.text);
    });
  } catch {}

  window.ZeroFote = { trigger: triggerFromBackground };
})();
