# Editable HTML Resume

An ATS-friendly HTML resume that is single-page by default and supports automatic multi-page resumes. It exports to PDF and is built to be edited by an AI agent (OpenCode, Claude Code, or any tool that can read Markdown and run commands).

The included content is a fictional sample persona (fullstack software engineer + AI engineer, ~2 years). Replace it with your real details before sending.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Active resume content and structure — the content source of truth |
| `styles.css` | Active layout, typography, colors, and print rules — the design source of truth |
| `resume.pdf` | Generated output — never edit by hand |
| `generate-pdf.mjs` | Renders `index.html` to `resume.pdf` with headless Chrome |
| `preview.mjs` | Local preview server (`npm run preview`) |
| `verify.mjs` | Structural PDF checks: page budget, page size, name, contacts, every section heading (`npm test`) |
| `verify-lib.mjs` | Shared parsing and formatting helpers for verification and PDF generation |
| `verify.test.mjs` | Unit tests for `verify-lib.mjs` |
| `templates/` | Design references as PDFs (for example `classic-burgundy.pdf`) |
| `commands/` | Canonical AI-agent command instructions |
| `commands/section-catalog.md` | Predefined sections, placements, content fields, and HTML patterns |
| `docs/superpowers/` | Design specs and implementation plans for larger changes |
| `AGENT.md` | Full project guide for AI agents |
| `AGENTS.md`, `CLAUDE.md` | Pointers to `AGENT.md` |

## Preview

```bash
npm run preview
```

Starts a local server at `http://127.0.0.1:4173` and opens it in your browser. The preview uses the current `index.html` and `styles.css`, so edits appear on refresh — no PDF generation needed.

- `PORT=4174 npm run preview` — use a different port
- `HOST=0.0.0.0 npm run preview` — expose the preview on your local network

The toolbar has two actions:

- **Print / Save as PDF** — opens the browser print dialog using the current HTML; choose “Save as PDF” there if you want a quick file
- **Download PDF** — downloads the last generated `resume.pdf` (may be stale after edits)

You can also open `index.html` directly in a browser, but the preview server is recommended because it serves the PDF link and all assets consistently.

## Regenerate the PDF

```bash
npm install   # first time only
npm run pdf
```

`npm run pdf` is only needed when you want the final `resume.pdf` (or to run `npm test`). It is not required for previewing.

The script uses an installed Chrome/Chromium. It auto-detects common locations; if needed, set `CHROME_PATH`:

```bash
CHROME_PATH=/path/to/chrome npm run pdf
```

## Verify

```bash
npm test
```

This runs unit tests on the verifier helpers, then checks the current name, contact links, page budget, page size, every `<h2>` section heading, and absence of placeholder text. It requires at least three sections and that every heading in `index.html` also appears in `resume.pdf`. The checks are generic, so they keep working after you replace the sample content.

## Editing with an AI agent

All content lives in `index.html`; all styling lives in `styles.css`. Four commands are available in OpenCode (`/use-template`, `/update-profile`, `/import-resume`, `/add-section`) and Claude Code. For other AI tools, ask the agent to read the matching file in `commands/` and follow it.

| Command | What it does |
| --- | --- |
| `/use-template <name>` | Rebuilds `index.html` and `styles.css` from `templates/<name>.pdf`, preserving content and setting the page budget from the template |
| `/update-profile` | Collects your details and replaces the sample content, preserving the design |
| `/import-resume <path>` | Imports content from an existing resume (PDF, DOCX, TXT/Markdown, image) into the current design |
| `/add-section <section> <placement>` | Adds a section before, after, between, or at the end of existing sections, using `commands/section-catalog.md` for guidance |

Guidelines:

- Templates are stored as PDFs only. There are no duplicate per-template HTML/CSS folders.
- Content commands never change the design; the template command never changes the content.
- Facts — dates, companies, titles, metrics, and contact details — are preserved, never invented.
- `<html data-pages="N">` holds the maximum page budget. Missing means one page. `/use-template` sets it from the template; `/add-section` raises it to at least 2; any command that renders more pages raises it to the actual count. It is never lowered automatically, except `/use-template`, which resets it from the new template.
- A one-page budget has no footer. Multi-page resumes get `Name — Page X of Y` on every page.
- Every change ends with `npm run pdf` and `npm test`, and every rendered page is inspected.

For more detail, see `AGENT.md`. If you prefer to edit directly, ask an AI tool to change the text in `index.html` or the accent color (`--accent` in `styles.css`), then regenerate and verify.

## Notes

- Sample persona and metrics are fictional — replace them with your real details before sending.
- The body text is intentionally darker than the original template (`#4a4a4a` vs `#999999`) for print readability and ATS contrast.
- Links in the header are clickable in the PDF but render as plain text, so the resume stays ATS-friendly.
