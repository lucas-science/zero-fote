<div align="center">

<img src="docs/assets/logo.png" width="96" alt="Zéro Fôte logo">

# Zéro Fôte

**Select. Click. Fixed.**

The AI proofreader that lives in your Chrome, right where you write.

[![License: MIT](https://img.shields.io/badge/license-MIT-FF5A1F)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-FF3D7F?logo=googlechrome&logoColor=white)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-12A150)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-7B5CFF?style=flat)](#contributing)

[**Website**](https://lucas-science.github.io/zero-fote/) · [**Install**](#install) · [**Report a bug**](https://github.com/lucas-science/zero-fote/issues)

<img src="docs/assets/demo.gif" width="720" alt="Demo: text is selected, corrected, then replaced">

</div>

## Why Zéro Fôte?

- **One click away**: select text and the ✦ pill appears.
- **See what changes**: every correction is shown word by word.
- **Replace in place** in editable fields, with `Ctrl+Z` to undo.
- **Keep your voice**: the AI is told to correct, not to rephrase.
- **Change the tone**: when your text is spotless, try a Pro or Friendly style right in your message.
- **No subscription**: bring your own [Groq](https://console.groq.com/keys) key, with a free tier available.
- **Lightweight**: plain JavaScript, no build step, no dependencies.

## Change the tone

No mistakes? Pick **Pro** or **Friendly**, then flip between three styles. Each one is previewed directly in your message, and the card never covers your text.

Changed your mind later? Select the new text again: the same styles come back instantly, without a new request, even if your selection is a bit off.

| Pro | Friendly |
|---|---|
| **Direct**: short sentences, one idea each | **Warm**: kind and simple, no emoji |
| **Structured**: key facts as bullet points | **Casual**: lighter, one emoji at most |
| **Short**: the request first, nothing more | **Chat**: like a Slack or LinkedIn message |

Like a style? Hit ☆ **Always use** to skip the choice next time, or set it in the popup's settings.

<div align="center">
<img src="docs/assets/tone.gif" width="720" alt="Demo: a spotless email is rewritten in Pro then Friendly styles, previewed in place, then kept">
</div>

## Install

1. [Download the project](https://github.com/lucas-science/zero-fote/archive/refs/heads/main.zip) and unzip it, or clone it:

   ```bash
   git clone https://github.com/lucas-science/zero-fote.git
   ```

2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder.
4. Follow the welcome page to paste your [Groq key](https://console.groq.com/keys), then reload your open tabs.

## Usage

| Action | How |
|---|---|
| Correct | Select text → **✦ Correct**, right-click, or `Alt+Shift+C` |
| Replace (or copy) | `Enter` |
| Switch style | `←` `→` |
| Undo a new tone | `Esc` |
| Close | `Esc` |
| Correct pasted text | Extension icon |

<div align="center">
<img src="docs/assets/popup.png" width="300" alt="The popup and its settings">
</div>

## Privacy

- Text goes straight from your browser to Groq, **only when you run a correction**. Setting up a key sends one short test sentence.
- Your key is stored in Chrome, on your computer. It is sent only to Groq.
- No server in between, no usage analytics.
- The welcome page and popup load a font from Google Fonts.
- By default Groq does not retain your text, but logs may be kept for up to 30 days ([details](https://console.groq.com/docs/your-data)).

## Known limits

- 4,000 characters per correction.
- Google Docs is not supported.
- AI can be wrong: read before you replace.

## Contributing

An idea, a bug, an improvement? [Issues](https://github.com/lucas-science/zero-fote/issues) and pull requests are welcome.

Start commit messages and PR titles with `feat:`, `fix:` or another [Conventional Commits](https://www.conventionalcommits.org) prefix: each merge into `main` bumps the version and publishes a release with the ready-to-upload ZIP. Details in [CLAUDE.md](CLAUDE.md).

```
background.js   Groq calls, context menu, shortcut
content/        pill, correction card, word-level diff
onboarding/     welcome page and key setup
popup/          quick correction and settings
shared/         colors, fonts, theme
docs/           website
scripts/        version bump and ZIP packaging
```

Edit the code, hit ⟳ in `chrome://extensions`, done.

**Design:** motion and materials are inspired by the [apple-design skill](https://www.ui-skills.com/skills/emilkowalski/apple-design). Changing the UI? It's a good reference.

If Zéro Fôte saves you from a "your welcome", leave a ⭐

## License

[MIT](LICENSE). Independent project, not affiliated with Groq.
