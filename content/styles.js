globalThis.ZF_STYLES = `
:host { all: initial; }

.zf {
  --accent: #FF5A1F;
  --grad: linear-gradient(135deg, #FF8A3D 0%, #FF3D7F 100%);
  --surface: rgba(255, 251, 247, 0.84);
  --surface-solid: #FFFBF7;
  --text: #1C1917;
  --text-2: #78716C;
  --ring: rgba(28, 25, 23, 0.08);
  --soft: rgba(28, 25, 23, 0.06);
  --soft-hover: rgba(28, 25, 23, 0.1);
  --ins: #0F7A4A;
  --ins-bg: #D9F7E8;
  --del: #E5484D;
  --ok: #12A150;
  --spring: linear(0, 0.05, 0.159, 0.288, 0.415, 0.53, 0.628, 0.71, 0.776, 0.828, 0.87, 0.901, 0.926, 0.945, 0.959, 0.969, 0.977, 0.983, 0.988, 0.991, 0.993, 0.995, 0.996, 0.997, 1);
  --spring-bounce: linear(0, 0.021, 0.075, 0.151, 0.239, 0.333, 0.428, 0.519, 0.604, 0.681, 0.749, 0.809, 0.86, 0.902, 0.936, 0.964, 0.985, 1.001, 1.012, 1.02, 1.025, 1.028, 1.028, 1.028, 1.026, 1.024, 1.022, 1.019, 1.016, 1.014, 1.011, 1.009, 1.007, 1.005, 1.004, 1.003, 1);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
  color: var(--text);
  -webkit-font-smoothing: antialiased;
}
.zf.dark {
  --surface: rgba(34, 30, 28, 0.84);
  --surface-solid: #221E1C;
  --text: #F5F0EB;
  --text-2: #A8A29E;
  --ring: rgba(255, 255, 255, 0.1);
  --soft: rgba(255, 255, 255, 0.08);
  --soft-hover: rgba(255, 255, 255, 0.13);
  --ins: #5BE3A1;
  --ins-bg: rgba(91, 227, 161, 0.16);
  --del: #FF6B6B;
  --ok: #5BE3A1;
}
.zf *, .zf *::before, .zf *::after { box-sizing: border-box; margin: 0; }

.pill {
  position: fixed;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px 0 11px;
  border: 0;
  border-radius: 999px;
  background: var(--grad);
  color: #fff;
  font-weight: 600; font-size: 13px; line-height: 1;
  font-family: inherit;
  letter-spacing: 0.01em;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 6px 20px rgba(255, 90, 31, 0.35), 0 1px 2px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.35);
  transform-origin: 12px 0;
  animation: pill-in 470ms var(--spring-bounce) backwards;
  transition: transform 100ms ease-out, box-shadow 200ms ease;
}
.pill:hover { box-shadow: 0 8px 26px rgba(255, 90, 31, 0.45), 0 1px 2px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.35); }
.pill:active { transform: scale(0.97); }
.pill:focus-visible { outline: 3px solid rgba(255, 90, 31, 0.4); outline-offset: 2px; }
.pill svg { width: 14px; height: 14px; transition: transform 300ms var(--spring-bounce); }
.pill:hover svg { transform: rotate(45deg) scale(1.1); }
.pill.out { animation: fade-out 120ms ease-in forwards; pointer-events: none; }
.pill kbd { font-weight: 500; font-size: 11px; line-height: 1; font-family: inherit; opacity: 0.75; margin-left: 2px; }

@keyframes pill-in {
  from { opacity: 0; transform: scale(0.6) translateY(-4px); }
}
@keyframes fade-out { to { opacity: 0; transform: scale(0.9); } }

.card {
  position: fixed;
  width: min(384px, calc(100vw - 24px));
  border-radius: 18px;
  background: var(--surface);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  box-shadow: 0 0 0 1px var(--ring), 0 18px 50px rgba(0, 0, 0, 0.18), 0 2px 8px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.35);
  overflow: hidden;
  animation: card-in 475ms var(--spring) backwards;
  font-size: 14px;
  line-height: 1.5;
}
.card { display: flex; flex-direction: column; }
.card > .head { flex: none; }
.body { display: flex; flex-direction: column; min-height: 0; }
.body > * { flex: none; }
.body > .text { flex: 0 1 auto; min-height: 48px; }
.card.docked { transition: top 420ms var(--spring), left 420ms var(--spring); }
.card.out { animation: card-out 160ms ease-in forwards; pointer-events: none; }
@keyframes card-in {
  from { opacity: 0; transform: scale(0.88); filter: blur(8px); }
}
@keyframes card-out {
  to { opacity: 0; transform: scale(0.94); filter: blur(4px); }
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 10px 4px 14px;
}
.logo {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: var(--grad);
  color: #fff;
  flex: none;
}
.logo svg { width: 11px; height: 11px; }
.brand { font-weight: 650; font-size: 12.5px; letter-spacing: 0.01em; color: var(--text-2); flex: 1; }
.close {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  transition: background 150ms ease, transform 100ms ease-out;
}
.close:hover { background: var(--soft); color: var(--text); }
.close:active { transform: scale(0.92); }
.close svg { width: 12px; height: 12px; }

.text {
  padding: 6px 16px 14px;
  font-size: 15px;
  line-height: 1.6;
  letter-spacing: -0.005em;
  max-height: 240px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  scrollbar-width: thin;
}
.text.loading {
  background: linear-gradient(100deg, var(--text-2) 30%, var(--text) 50%, var(--text-2) 70%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: shimmer 1.3s linear infinite;
}
@keyframes shimmer {
  from { background-position: 100% 0; }
  to { background-position: -150% 0; }
}

.del {
  color: var(--del);
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
  opacity: 0.7;
}
.ins {
  display: inline;
  color: var(--ins);
  background: var(--ins-bg);
  border-radius: 5px;
  padding: 1px 3px;
  margin: 0 1px;
  font-weight: 560;
  animation: pop 420ms var(--spring-bounce) backwards;
  animation-delay: calc(var(--i, 0) * 45ms + 60ms);
}
@keyframes pop {
  from { opacity: 0; filter: blur(3px); }
}

.foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 10px 10px 16px;
  border-top: 1px solid var(--ring);
}
.meta {
  flex: 1;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.meta b { color: var(--text); font-weight: 650; }
.dots span {
  display: inline-block;
  width: 4px;
  height: 4px;
  margin-left: 3px;
  border-radius: 50%;
  background: currentColor;
  animation: dot 1s ease-in-out infinite;
}
.dots span:nth-child(2) { animation-delay: 150ms; }
.dots span:nth-child(3) { animation-delay: 300ms; }
@keyframes dot { 0%, 100% { opacity: 0.25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-2px); } }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border: 0;
  border-radius: 11px;
  font-weight: 600; font-size: 13px; line-height: 1;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 100ms ease-out, background 150ms ease, box-shadow 200ms ease;
}
.btn:active { transform: scale(0.97); }
.btn:focus-visible { outline: 3px solid rgba(255, 90, 31, 0.4); outline-offset: 2px; }
.btn.primary {
  background: var(--grad);
  color: #fff;
  box-shadow: 0 4px 14px rgba(255, 90, 31, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}
.btn.primary:hover { box-shadow: 0 6px 20px rgba(255, 90, 31, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.3); }
.btn.ghost { background: var(--soft); color: var(--text); }
.btn.ghost:hover { background: var(--soft-hover); }
.btn.done { background: var(--ins-bg); color: var(--ins); box-shadow: none; }
.btn svg { width: 14px; height: 14px; }

.state {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 8px 16px 16px;
}
.emoji {
  font-size: 26px;
  line-height: 1;
  animation: pop-emoji 520ms var(--spring-bounce) backwards;
}
@keyframes pop-emoji { from { opacity: 0; transform: scale(0.4) rotate(-20deg); } }
.state h3 { font-size: 15px; font-weight: 680; letter-spacing: -0.01em; line-height: 1.3; }
.state p { font-size: 13px; color: var(--text-2); margin-top: 2px; }
.state .btn { margin-top: 10px; }

.tones {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
}
.state .tones .btn { margin-top: 0; }
.tones-label { font-size: 12.5px; font-weight: 600; color: var(--text-2); margin-right: 2px; }

.btn.chip {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--soft);
  color: var(--text);
  font-size: 12.5px;
}
.btn.chip:hover { background: var(--soft-hover); }
.btn.chip[aria-checked="true"] {
  background: var(--grad);
  color: #fff;
  box-shadow: 0 3px 10px rgba(255, 90, 31, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.btn.link {
  height: 30px;
  padding: 0 6px;
  background: none;
  color: var(--text-2);
  font-size: 12.5px;
  font-weight: 600;
}
.btn.link:hover { color: var(--text); }
.btn.star { margin-left: -6px; }
.btn.star svg { width: 13px; height: 13px; transition: transform 300ms var(--spring-bounce); }
.btn.star.on { color: var(--accent); }
.btn.star.on svg { fill: currentColor; transform: rotate(72deg); }

.rw {
  display: grid;
  gap: 10px;
  padding: 4px 16px 10px;
}
.seg {
  display: flex;
  padding: 3px;
  border-radius: 11px;
  background: var(--soft);
}
.seg-btn {
  flex: 1;
  height: 28px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-weight: 600;
  font-size: 12.5px;
  line-height: 1;
  cursor: pointer;
  transition: background 200ms ease, color 200ms ease, box-shadow 200ms ease, transform 100ms ease-out;
}
.seg-btn:active { transform: scale(0.97); }
.seg-btn:focus-visible { outline: 3px solid rgba(255, 90, 31, 0.4); outline-offset: 1px; }
.seg-btn[aria-checked="true"] {
  background: var(--surface-solid);
  color: var(--text);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1), 0 0 0 1px var(--ring);
}
.chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.text.swap { animation: swap 180ms ease-out; }
@keyframes swap { from { opacity: 0.2; } }

.hint { padding: 4px 16px 16px; color: var(--text-2); font-size: 13px; }

@media (prefers-reduced-motion: reduce) {
  .pill, .card, .ins, .emoji { animation: fade-in 200ms ease backwards; }
  .pill.out, .card.out { animation: fade-out-plain 150ms ease forwards; }
  .text.swap { animation: none; }
  .card.docked { transition: none; }
  .btn.star svg { transition: none; }
  .text.loading { animation: none; color: var(--text-2); background: none; }
  .pill svg, .pill:hover svg { transition: none; transform: none; }
}
@keyframes fade-in { from { opacity: 0; } }
@keyframes fade-out-plain { to { opacity: 0; } }

@media (prefers-reduced-transparency: reduce) {
  .card { background: var(--surface-solid); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (prefers-contrast: more) {
  .card { background: var(--surface-solid); box-shadow: 0 0 0 2px var(--text); }
  .del { opacity: 1; }
  .seg-btn[aria-checked="true"], .btn.chip[aria-checked="true"] { box-shadow: 0 0 0 2px var(--text); }
}
`;
