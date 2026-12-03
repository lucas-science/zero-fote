(() => {
  if (window.__zeroFote) return;
  window.__zeroFote = true;

  const ICONS = {
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5c.5 4.9 2.2 9 10.5 10.5-8.3 1.5-10 5.6-10.5 10.5C11.5 17.6 9.8 13.5 1.5 12 9.8 10.5 11.5 6.4 12 1.5z"/></svg>',
    close: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="2"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>',
    star: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></svg>',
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

  const TONES = {
    pro: { label: "Pro", emoji: "👔", styles: [["direct", "Direct"], ["structured", "Structured"], ["short", "Short"]] },
    friendly: { label: "Friendly", emoji: "👋", styles: [["warm", "Warm"], ["casual", "Casual"], ["chat", "Chat"]] }
  };

  const FIELD_TYPES = new Set(["text", "search", "email", "url", "tel", ""]);
  const MAX_CHARS = 4000;

  let settings = { pillEnabled: true, theme: "auto", rewriteStyle: "ask" };
  let host, root, wrap, pill, card;
  let pillCtx = null;
  let pointer = null;
  let showTimer = 0;
  let reqId = 0;
  let closeTimer = 0;
  let cardApi = null;

  const darkQuery = matchMedia("(prefers-color-scheme: dark)");

  try {
    chrome.storage.local.get(settings).then((s) => {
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
    const body = el("div", "body");
    body.setAttribute("aria-live", "polite");
    card.append(head, body);
    wrap.append(card);

    const thisCard = card;
    const isCurrent = () => card === thisCard;
    let live = null;

    const textRect = () => {
      if (ctx.kind === "field") return ctx.el.getBoundingClientRect();
      if (ctx.kind === "range" && ctx.range) return tightRect(live ? rangeIn(ctx.editable, live.start, live.end) : ctx.range);
      return null;
    };

    const place = () => {
      if (!isCurrent()) return;
      card.style.maxHeight = "none";
      const w = card.offsetWidth;
      let h = card.offsetHeight;
      let maxH = innerHeight - 24;
      const rect = textRect();
      const gap = 10;
      let x, y, origin;
      if (!rect) {
        x = Math.min(Math.max(12, at.x), innerWidth - w - 12);
        const below = at.y < innerHeight * 0.6;
        y = below ? Math.max(12, at.y) : Math.max(12, at.y + 32 - h);
        origin = below ? "0" : "100%";
      } else {
        const room = { below: innerHeight - 12 - rect.bottom - gap, above: rect.top - gap - 12, right: innerWidth - 12 - rect.right - gap, left: rect.left - gap - 12 };
        const clampY = (v) => Math.min(Math.max(12, v), innerHeight - h - 12);
        if (room.below >= h) {
          x = rect.left;
          y = rect.bottom + gap;
          origin = "0";
        } else if (room.above >= h) {
          x = rect.left;
          y = rect.top - gap - h;
          origin = "100%";
        } else if (room.right >= w) {
          x = rect.right + gap;
          y = clampY(rect.top);
          origin = "0";
        } else if (room.left >= w) {
          x = rect.left - gap - w;
          y = clampY(rect.top);
          origin = "0";
        } else {
          const below = room.below >= room.above;
          maxH = Math.max(150, below ? room.below : room.above);
          h = Math.min(h, maxH);
          x = rect.left;
          y = below ? Math.min(rect.bottom + gap, innerHeight - h - 12) : Math.max(12, rect.top - gap - h);
          origin = below ? "0" : "100%";
        }
        x = Math.min(Math.max(12, x), innerWidth - w - 12);
      }
      card.style.bottom = "auto";
      card.style.left = `${x}px`;
      card.style.top = `${Math.max(12, y)}px`;
      card.style.transformOrigin = `${Math.min(Math.max(16, at.x - x + 16), w - 16)}px ${origin}`;
      card.style.maxHeight = `${maxH}px`;
    };
    place();
    requestAnimationFrame(() => isCurrent() && card.classList.add("docked"));
    new ResizeObserver(place).observe(card);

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
      if (textRect()) return body.append(setFoot('Correcting<span class="dots"><span></span><span></span><span></span></span>'));
      const t = el("div", "text loading");
      t.textContent = ctx.text.trim();
      body.append(t, setFoot('Correcting<span class="dots"><span></span><span></span><span></span></span>'));
    };

    const showError = (code, detail, retry = run) => {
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
            } else retry();
          })
        );
      }
      s.append(emoji, txt);
      body.append(s);
    };

    const fixedStyle = () => {
      const [tone, style] = (settings.rewriteStyle || "").split(":");
      return TONES[tone]?.styles.some(([id]) => id === style) ? { tone, style } : null;
    };
    const styleName = (tone, style) => TONES[tone].styles.find(([id]) => id === style)[1];

    const showPerfect = () => {
      body.replaceChildren();
      const s = el("div", "state");
      s.innerHTML = '<div class="emoji">✨</div><div><h3>Spotless, zero mistakes</h3><p>Want a different tone?</p></div>';
      const actions = el("div", "tones");
      const fixed = fixedStyle();
      if (fixed) {
        const b = button(`Make it ${TONES[fixed.tone].label.toLowerCase()} · ${styleName(fixed.tone, fixed.style)}`, "primary", ICONS.spark, () => showRewrite(fixed.tone, fixed.style, true));
        actions.append(b);
        cardApi = { enter: () => b.click() };
      } else {
        actions.append(el("span", "tones-label", "Make it"));
        for (const [tone, t] of Object.entries(TONES)) {
          actions.append(button(`${t.emoji} ${t.label}`, "chip", "", () => showRewrite(tone)));
        }
        cardApi = {};
      }
      s.lastChild.append(actions);
      body.append(s);
    };

    const variants = {};
    let view = null;
    let current = null;
    const inPlace = !!ctx.editable && (ctx.kind === "field" || ctx.kind === "range");

    const applyLive = (text) => {
      const root = ctx.editable;
      if (!live) {
        live = ctx.kind === "field"
          ? { start: ctx.start, end: ctx.end, text: ctx.text }
          : { start: offsetIn(root, ctx.range.startContainer, ctx.range.startOffset), end: offsetIn(root, ctx.range.endContainer, ctx.range.endOffset), text: ctx.text };
      }
      if (live.text.replace(/\s+/g, " ").trim() === text.replace(/\s+/g, " ").trim()) return;
      if (ctx.kind === "field") {
        const f = ctx.el;
        f.focus();
        f.setSelectionRange(live.start, live.end);
        const ok = document.execCommand("insertText", false, text);
        if (!ok || f.value.slice(live.start, live.start + text.length) !== text) {
          f.setRangeText(text, live.start, live.end, "end");
          f.dispatchEvent(new Event("input", { bubbles: true }));
        }
        live.end = live.start + text.length;
        f.setSelectionRange(live.start, live.end);
      } else {
        root.focus();
        const sel = getSelection();
        const range = rangeIn(root, live.start, live.end);
        sel.removeAllRanges();
        sel.addRange(range);
        if (document.execCommand("insertText", false, text) && sel.focusNode) {
          live.end = offsetIn(root, sel.focusNode, sel.focusOffset);
        } else {
          range.deleteContents();
          const node = document.createTextNode(text);
          range.insertNode(node);
          live.end = offsetIn(root, node, node.length);
          root.dispatchEvent(new Event("input", { bubbles: true }));
        }
        sel.removeAllRanges();
        sel.addRange(rangeIn(root, live.start, live.end));
      }
      live.text = text;
    };

    const keepLive = () => {
      if (live && live.text !== ctx.text) window.dispatchEvent(new CustomEvent("zerofote:replaced"));
      closeCard();
    };

    const undoLive = () => {
      if (live) applyLive(ctx.text);
      closeCard();
    };

    const prefetch = (tone) => {
      if (variants[tone]) return;
      chrome.runtime
        .sendMessage({ type: "rewrite", text: ctx.text, tone })
        .then((res) => {
          if (res?.ok && isCurrent()) variants[tone] = res.variants;
        })
        .catch(() => {});
    };

    const showRewrite = async (tone, style, compact = false) => {
      const fixed = fixedStyle();
      style = style || (current?.tone === tone ? current.style : fixed?.tone === tone ? fixed.style : TONES[tone].styles[0][0]);
      view = { tone, style, compact };
      if (variants[tone]) return renderRewrite();
      const id = ++reqId;
      renderRewrite(true);
      let res;
      try {
        res = await chrome.runtime.sendMessage({ type: "rewrite", text: ctx.text, tone });
      } catch {
        res = { ok: false, error: "context" };
      }
      if (!isCurrent()) return;
      if (res?.ok) {
        variants[tone] = res.variants;
        prefetch(Object.keys(TONES).find((t) => t !== tone));
      }
      if (id !== reqId) return;
      if (!res || !res.ok) return showError(res?.error, res?.detail, () => showRewrite(tone, style, compact));
      renderRewrite();
    };

    const renderRewrite = (loading = false) => {
      const { tone, style, compact } = view;
      const swapping = body.querySelector(".rw") && !loading;
      body.replaceChildren();
      const top = el("div", "rw");
      const seg = el("div", "seg");
      seg.setAttribute("role", "radiogroup");
      seg.setAttribute("aria-label", "Tone");
      for (const [id, t] of Object.entries(TONES)) {
        const b = button(`${t.emoji} ${t.label}`, "", "", () => id !== tone && showRewrite(id));
        b.className = "seg-btn";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(id === tone));
        seg.append(b);
      }
      const chips = el("div", "chips");
      chips.setAttribute("role", "radiogroup");
      chips.setAttribute("aria-label", "Style");
      const list = compact ? TONES[tone].styles.filter(([id]) => id === style) : TONES[tone].styles;
      for (const [id, label] of list) {
        const b = button(label, "chip", "", () => {
          if (loading || id === style) return;
          view.style = id;
          renderRewrite();
        });
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(id === style));
        chips.append(b);
      }
      if (compact) {
        const more = button("Other styles", "link", "", () => {
          view.compact = false;
          renderRewrite(loading);
        });
        chips.append(more);
      }
      top.append(seg, chips);

      const t = inPlace || (loading && textRect()) ? null : el("div", `text${loading ? " loading" : ""}${swapping ? " swap" : ""}`);
      if (t) t.textContent = loading ? ctx.text.trim() : variants[tone][style].trim();
      const blocks = t ? [top, t] : [top];

      const cycle = (dir) => {
        if (loading) return;
        const ids = TONES[tone].styles.map(([id]) => id);
        view.style = ids[(ids.indexOf(style) + dir + ids.length) % ids.length];
        view.compact = false;
        renderRewrite();
      };

      if (loading) {
        body.append(...blocks, setFoot('Writing 3 styles<span class="dots"><span></span><span></span><span></span></span>'));
        cardApi = { arrow: cycle, escape: inPlace ? undoLive : null };

        return;
      }

      const key = `${tone}:${style}`;
      const mine = settings.rewriteStyle === key;
      const star = button(mine ? "Your style" : "Always use", `link star${mine ? " on" : ""}`, ICONS.star, () => {
        settings.rewriteStyle = mine ? "ask" : key;
        chrome.storage.local.set({ rewriteStyle: settings.rewriteStyle });
        renderRewrite();
      });
      star.setAttribute("aria-pressed", String(mine));
      star.title = mine ? "Ask me each time instead" : "Skip the choice next time";

      const text = variants[tone][style];
      if (inPlace) {
        applyLive(text);
        const undo = button("Undo", "ghost", "", undoLive);
        undo.title = "Put your text back (Esc)";
        const keep = button("Keep", "primary", ICONS.check, keepLive);
        keep.title = "Keep this version (Enter)";
        body.append(top, setFoot(star, [undo, keep]));
        place();
        cardApi = { enter: keepLive, arrow: cycle, escape: undoLive };
        return;
      }
      const copyBtn = button("Copy", ctx.editable ? "ghost" : "primary", ICONS.copy, async () => {
        await copyText(text);
        copyBtn.classList.add("done");
        copyBtn.innerHTML = `${ICONS.check}<span>Copied</span>`;
        setTimeout(() => isCurrent() && closeCard(), 900);
      });
      const buttons = [copyBtn];
      let replaceBtn = null;
      if (ctx.editable) {
        replaceBtn = button("Replace", "primary", ICONS.check, () => {
          replace(ctx, text);
          replaceBtn.classList.add("done");
          replaceBtn.querySelector("span").textContent = "Replaced";
          window.dispatchEvent(new CustomEvent("zerofote:replaced"));
          setTimeout(() => isCurrent() && closeCard(), 700);
        });
        buttons.push(replaceBtn);
      }
      body.append(...blocks, setFoot(star, buttons));
      cardApi = { enter: () => (replaceBtn || copyBtn).click(), arrow: cycle };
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

    const surroundings = () => {
      if (!ctx.editable) return null;
      const pad = 6000;
      if (ctx.kind === "field") {
        const base = Math.max(0, ctx.start - pad);
        return { base, full: ctx.el.value.slice(base, ctx.end + pad), start: ctx.start - base, end: ctx.end - base };
      }
      if (ctx.kind !== "range") return null;
      const root = ctx.editable;
      const all = document.createRange();
      all.selectNodeContents(root);
      const text = all.toString();
      const start = offsetIn(root, ctx.range.startContainer, ctx.range.startOffset);
      const end = offsetIn(root, ctx.range.endContainer, ctx.range.endOffset);
      const base = Math.max(0, start - pad);
      return { base, full: text.slice(base, end + pad), start: start - base, end: end - base };
    };

    const retarget = (span, base) => {
      if (ctx.kind === "field") {
        ctx.start = base + span.start;
        ctx.end = base + span.end;
        ctx.text = ctx.el.value.slice(ctx.start, ctx.end);
        ctx.el.setSelectionRange(ctx.start, ctx.end);
      } else {
        const r = rangeIn(ctx.editable, base + span.start, base + span.end);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        ctx.range = r.cloneRange();
        ctx.text = sel.toString();
      }
      place();
    };

    const run = async () => {
      const id = ++reqId;
      cardApi = null;
      if (ctx.text.length > MAX_CHARS) return showError("too-long");
      showLoading();
      const around = surroundings();
      let res;
      try {
        res = await chrome.runtime.sendMessage({ type: "correct", text: ctx.text, context: around && { full: around.full, start: around.start, end: around.end } });
      } catch {
        res = { ok: false, error: "context" };
      }
      if (id !== reqId || !isCurrent()) return;
      if (!res || !res.ok) return showError(res?.error, res?.detail);
      if (res.from && TONES[res.from.tone]) {
        current = res.from;
        if (res.span && around) retarget(res.span, around.base);
        showRewrite(res.from.tone, res.from.style);
      } else if (res.count === 0) showPerfect();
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

  function tightRect(range) {
    const root = range.commonAncestorContainer;
    const r = document.createRange();
    let box = null;
    const add = (rect) => {
      if (!rect.width && !rect.height) return;
      box = box
        ? { left: Math.min(box.left, rect.left), top: Math.min(box.top, rect.top), right: Math.max(box.right, rect.right), bottom: Math.max(box.bottom, rect.bottom) }
        : { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    };
    const walker = document.createTreeWalker(root.nodeType === 3 ? root.parentNode : root, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!range.intersectsNode(t)) continue;
      r.selectNodeContents(t);
      if (t === range.startContainer) r.setStart(t, range.startOffset);
      if (t === range.endContainer) r.setEnd(t, range.endOffset);
      for (const rect of r.getClientRects()) add(rect);
    }
    return box || range.getBoundingClientRect();
  }

  function offsetIn(root, node, offset) {
    const r = document.createRange();
    r.setStart(root, 0);
    r.setEnd(node, offset);
    return r.toString().length;
  }

  function pointIn(root, n) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let acc = 0;
    let last = null;
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (n <= acc + t.length) return [t, n - acc];
      acc += t.length;
      last = t;
    }
    return last ? [last, last.length] : [root, root.childNodes.length];
  }

  function rangeIn(root, start, end) {
    const r = document.createRange();
    r.setStart(...pointIn(root, start));
    r.setEnd(...pointIn(root, end));
    return r;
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
        if (cardApi?.escape) cardApi.escape();
        else closeCard();
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        const focused = root.activeElement;
        if (focused && focused.tagName === "BUTTON") focused.click();
        else cardApi?.enter?.();
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && cardApi?.arrow) {
        e.preventDefault();
        e.stopPropagation();
        cardApi.arrow(e.key === "ArrowLeft" ? -1 : 1);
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
