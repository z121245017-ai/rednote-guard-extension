# Chrome Web Store Listing Draft — RedNote Guard & Exporter

## Store Title
RedNote Guard & Exporter | 小红书合规卫士与本地导出助手

## Short Description (<= 132 chars)
100% local-first Xiaohongshu compliance scanner & Chinese rewriter + offline CSV/Markdown/JSON note & comment exporter. Zero network calls.

## Detailed Description (Bilingual)

**RedNote Guard & Exporter** helps Xiaohongshu (RedNote) creators pre-check drafts before publishing and back up notes/comments locally — with **100% local processing and zero outbound network requests**.

### Key Features
1. **Compliance Scanner & One-Click Chinese Rewrite**
   - Detects China Advertising Law extreme words (`最`, `第一`, `唯一`, `绝对`, `全网最低`, `100%`, etc.).
   - Flags medical/cosmetic efficacy overclaims (`根治`, `药效`, `美白祛斑`, `三天见效`, etc.).
   - Spots off-platform traffic diversion phrases (`加V`, `vx`, `微信`, `私信领`, `扫码进群`, etc.).
   - Supports user-customizable wordlists (`敏感词=>替换词`) stored locally.
   - Calculates a `0–100` risk score, groups matched snippets by category, and generates compliant Chinese rewrites with one-click copy or editor autofill.

2. **Local Note & Comment Exporter**
   - Extracts title, author, tags, body text, and comment threads from Xiaohongshu note pages and creator editors (plus manual paste & built-in sample fallback).
   - Pure client-side Blob downloads:
     - **CSV (UTF-8 BOM)**: Opens cleanly in Excel without garbled Chinese characters.
     - **Markdown**: Obsidian & Notion ready with YAML frontmatter.
     - **JSON**: Structured note + comment + compliance report payload.

3. **Privacy-First Architecture**
   - `connect-src 'none'` in Manifest V3 CSP — physically blocks any outbound `fetch`, `XHR`, or `WebSocket` calls.
   - Zero cookies accessed, zero `<all_urls>`, zero telemetry.

---

## Category
Productivity / 效率工具

## Single Purpose Description
Scan Xiaohongshu note drafts for compliance risks and export notes/comments locally as CSV, Markdown, or JSON without sending any data to external servers.

## Permission Justifications
- `activeTab`: Reads text/comments from the currently active tab only when the user explicitly clicks "抓取当前页" (Capture Page).
- `scripting`: Injects the local DOM extraction and rewrite-fill helper into the active tab upon user action.
- `storage`: Persists the user's custom sensitive wordlist locally in `chrome.storage.local`.

## Privacy Policy URL
`https://z121245017-ai.github.io/rednote-guard-extension/privacy.html`
