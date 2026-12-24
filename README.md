<div align="center">

# Single-File Tools

**14 tiny tools. One HTML file each.**
No install · no build step · no tracking · no network requests — save any tool and it works offline, forever.

[![Tools](https://img.shields.io/badge/tools-14-2f5bea)](#tools)
[![Dependencies](https://img.shields.io/badge/dependencies-0-0b7a48)](#why-single-file)
[![Network requests](https://img.shields.io/badge/network%20requests-0-0b7a48)](#privacy)
[![License](https://img.shields.io/badge/license-MIT-0b7a48)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2f5bea)](CONTRIBUTING.md)

**[▶ Open the live demo](https://gyy147852qq-boop.github.io/single-file-tools/)** · [中文说明](README.zh-CN.md)

<img src="docs/screenshot.png" alt="Single-File Tools home page" width="820">

</div>

## Why single-file?

Most "online tools" sites want a server, a build step, an account, or your data. These don't.

- **One file = one tool.** Inline CSS, inline JS, zero dependencies. Copy `tools/json-formatter.html` to a USB stick and it still works.
- **Works with Wi-Fi off.** Open DevTools → Network and reload: not a single request.
- **Small enough to audit.** ~9 KB on average per tool — you can read the whole thing before trusting it.
- **Yours forever.** A hosted tool can vanish, paywall, or break. A file on your disk can't.

## Tools

| Tool | What it does | Category |
|------|--------------|----------|
| [JSON Formatter](tools/json-formatter.html) | Format, validate, sort keys and minify JSON with line/column errors | Text & Data |
| [Text Tools](tools/text-tools.html) | Count characters, words, lines, reading time; convert to any text case | Text & Data |
| [Diff Checker](tools/diff-checker.html) | Line-by-line comparison with additions and deletions highlighted | Text & Data |
| [Regex Tester](tools/regex-tester.html) | Live JavaScript regex testing with highlighted matches and capture groups | Text & Data |
| [Number Base Converter](tools/number-base.html) | Binary / octal / decimal / hex / any base 2–36, powered by BigInt | Text & Data |
| [Base64 Encoder](tools/base64.html) | Encode & decode Base64, UTF-8 aware, URL-safe option | Encoding |
| [URL Encoder](tools/url-encoder.html) | Percent-encode or decode query components and full URLs | Encoding |
| [Image to Base64](tools/image-to-base64.html) | Turn an image into a Base64 data URI for CSS or HTML | Encoding |
| [Hash Generator](tools/hash-generator.html) | SHA-1 / SHA-256 / SHA-384 / SHA-512 via the Web Crypto API | Security |
| [JWT Decoder](tools/jwt-decoder.html) | Inspect a JWT: header, payload, and exp / iat / nbf claims | Security |
| [Password Generator](tools/password-generator.html) | Random passwords with entropy estimate and strength meter | Security |
| [UUID Generator](tools/uuid-generator.html) | RFC 4122 version-4 UUIDs in bulk, formatted your way | Security |
| [Timestamp Converter](tools/timestamp-converter.html) | Unix seconds / milliseconds ↔ ISO 8601, local time, relative time | Time |
| [Color Converter](tools/color-converter.html) | HEX / RGB / HSL / HSV, shades & tints, WCAG contrast checker | Design |

## Quick start

**1. Use it now** — open the [live demo](https://gyy147852qq-boop.github.io/single-file-tools/) and click a tool.

**2. Keep just one tool** — save it to your computer and double-click it:

```bash
curl -O https://raw.githubusercontent.com/gyy147852qq-boop/single-file-tools/main/tools/json-formatter.html
```

(Or right-click a tool link → *Save link as…* — same thing, no terminal needed.)

**3. Get them all**

```bash
git clone https://github.com/gyy147852qq-boop/single-file-tools.git
open single-file-tools/index.html
```

## Privacy

- **No analytics, no cookies, no accounts, no fonts from a CDN.**
- **No network APIs at all** — `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` and external resources are blocked by `scripts/check.mjs`, which runs on every pull request.
- `localStorage` is used for exactly one thing: remembering your light/dark theme.
- Everything you type, paste, hash or open stays inside the tab.

## Add a tool

Every tool must be **one self-contained `.html` file** in `tools/`:

1. Inline `<style>` and `<script>` only — no external CSS, JS, fonts, images or icons.
2. No network calls of any kind. The page must work from `file://` with the network disconnected.
3. Keep it under 100 KB, include `<meta charset>`, viewport, description and a `<title>`, and support dark mode (`prefers-color-scheme`).
4. Add an entry to the `TOOLS` manifest in `index.html`.
5. Run the checks:

```bash
node scripts/check.mjs   # single-file rules, syntax, manifest, size
node scripts/test.mjs    # logic tests in a tiny DOM stub
```

CI runs both on every push and pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## Help wanted

Small, focused tools that fit the rules above — a **QR code generator**, **Markdown preview**, **cron expression explainer**, **CSV ↔ JSON**, **image resizer**, **curl → fetch converter**, and translations are all welcome. Open an issue with your idea first if you'd like feedback.

## License

[MIT](LICENSE) — do whatever you like with these files.

If one of these tools saved you a click, a ⭐ helps someone else find it.