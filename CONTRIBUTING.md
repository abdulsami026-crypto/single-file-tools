# Contributing

Thanks for wanting to add a tool! This project has one hard rule:

> **A tool is one self-contained HTML file.** If it needs a server, a build step, or a CDN, it does not belong here.

## Ground rules for a new tool

1. **One file in `tools/`** — e.g. `tools/qr-code-generator.html`. Inline `<style>` and `<script>` only. No `<link>`, no `<script src>`, no external fonts, images or icons.
2. **No network access** — no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`. The tool must work when opened from `file://` with the network disconnected.
3. **Stay small** — under 100 KB. If you need data or lookup tables, keep them compact.
4. **Required `<head>`** — `<!doctype html>`, `<meta charset="utf-8">`, viewport meta, `<meta name="description">`, a descriptive `<title>`.
5. **Match the house style** — copy the header/footer and CSS variables from any existing tool in `tools/`. Support dark mode through `prefers-color-scheme` (with the `data-theme` override) and the `◐` theme toggle.
6. **Accessibility** — label every input, keep buttons real `<button>`s, make sure the page works from the keyboard.
7. **Register it** — add an object to the `TOOLS` array in `index.html` (id, file, name, cat, icon, hue, desc, tags). The check script fails if a tool on disk is missing from the manifest, or the manifest points to a file that does not exist.
8. **Add tests** — export pure logic as top-level functions and add assertions in `scripts/test.mjs`. DOM-only behaviour is fine to skip, but parsers and converters should be covered.

## Before opening a PR

```bash
node scripts/check.mjs   # single-file rules, syntax, manifest, size
node scripts/test.mjs    # logic tests
```

Both must pass. CI runs the same two commands on every push and pull request.

## What gets merged quickly

- Small, focused tools that solve one thing well (QR code, Markdown preview, cron explainer, CSV ↔ JSON, image resizer …).
- Bug fixes with a clear reproduction.
- Accuracy improvements to existing tools (time zones, Unicode handling, edge cases).
- Translations and clearer error messages.

## What gets declined

- Anything that needs a backend, API key, account or external script.
- Bundlers, frameworks, minifiers, or a build step — plain ES2017+ in one `<script>` is the whole toolchain.
- Copy-pasted code you cannot explain, and minified blobs that cannot be audited.

## Style

- 2-space indentation inside `<script>` and `<style>`; ES5-flavoured `function` declarations are welcome, modern syntax is fine as long as it runs in current browsers.
- Keep user-facing copy short, concrete and in English. No jargon, no emoji spam.
- Escape every interception of user input: prefer `textContent` over `innerHTML`.

## Reporting bugs

Open an issue with: the tool name, what you expected, what happened, browser and version. A screenshot helps.