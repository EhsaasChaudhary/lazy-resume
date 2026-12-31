# AGENT.md — Project guide for AI agents

This folder is a single-page-by-default, ATS-friendly HTML resume with automatic multi-page support and a one-command PDF exporter. It is designed to be edited by AI agents such as OpenCode or Claude Code.

## Project map

| Path | Role |
| --- | --- |
| `index.html` | Active resume content and structure. **Source of truth for content.** |
| `styles.css` | Active design, screen styles, and print styles. **Source of truth for design.** |
| `resume.pdf` | Generated output. Never edit by hand. |
| `generate-pdf.mjs` | Renders `index.html` to `resume.pdf` using headless Chrome. |
| `preview.mjs` | Local preview server (`npm run preview`). |
| `verify.mjs` | Structural PDF checks: page budget, page size, name, contacts, every section heading, placeholders (`npm test`). |
| `verify-lib.mjs` | Shared parsing and formatting helpers for the verifier and PDF renderer. |
| `verify.test.mjs` | Unit tests for `verify-lib.mjs`. |
| `templates/<name>.pdf` | Design references. Rendered only for inspection, never served as the resume. |
| `commands/*.md` | Canonical command instructions for any AI agent. |
| `commands/section-catalog.md` | Predefined sections, placements, content fields, and HTML patterns for `/add-section`. |
| `.opencode/commands/*.md` | OpenCode slash-command wrappers. |
| `.claude/commands/*.md` | Claude Code slash-command wrappers. |
| `docs/superpowers/specs/` | Design specs for larger changes. |
| `docs/superpowers/plans/` | Implementation plans for larger changes. |
| `AGENTS.md`, `CLAUDE.md` | Pointers to this file. |

## Commands

### `/use-template <name>`

Rebuild the active design (`index.html` + `styles.css`) from `templates/<name>.pdf`, preserving the current resume content.

Full instructions: `commands/use-template.md`.

### `/update-profile`

Replace the demo content with the user's real details, preserving the current design.

Full instructions: `commands/update-profile.md`.

### `/import-resume <path>`

Import content from an existing resume file (PDF, DOCX, TXT/Markdown, or image) into the current design.

Full instructions: `commands/import-resume.md`.

### `/add-section <section> <placement>`

Add a user-supplied section at a chosen position, raise the page budget to at least 2, render, inspect every page, and verify.

Full instructions: `commands/add-section.md`. Section guidance: `commands/section-catalog.md`.

For other AI tools, ask the agent to read the matching file in `commands/` and follow it with the user's arguments. The command files are plain Markdown and contain no model-specific syntax.

## Source-of-truth rules

1. `index.html` is the only content source. Do not create a separate profile/data file.
2. `styles.css` is the only design source. Do not duplicate templates as HTML/CSS folders.
3. `templates/*.pdf` are references. A template becomes active only after an agent rebuilds `index.html` and `styles.css` from it.
4. `resume.pdf` is generated. Regenerate it with `npm run pdf`; do not edit it directly.
5. Preserve facts: dates, companies, titles, metrics, and contact details. Never invent achievements or numbers.
6. `data-pages` on `<html>` is the maximum page budget; missing means `1`. `/use-template` sets it to the template's page count, `/add-section` raises it to at least `2`, and any command that finds the rendered PDF over budget raises it to the actual count. Never lower it automatically, except `/use-template`, which resets it from the new template. If content should fit in fewer pages, tighten spacing or rephrase first; ask before removing substantive facts.
7. Keep the resume ATS-friendly: single column, real text, standard section headings, no tables or icon-only labels.
8. Section headings must be `<h2>`; entry titles must be `<h3>`. The verifier and page-break rules depend on this.
9. Keep the print rules intact: CSS `@page` margins, `print-color-adjust: exact`, toolbar hidden in print, `break-inside: avoid` on entries, and `break-after: avoid` on section headings. Do not pass a `margin` option to `page.pdf`; CSS margins win.
10. The continuation footer (`Name — Page X of Y`) appears only when `data-pages > 1`. A one-page budget keeps the footer-free look.
11. Escape HTML entities in content. Keep `tel:`, `mailto:`, and `https://` links valid.
12. Do not change the design during content-only commands. Do not change the content during design-only commands.
13. Before a destructive rewrite, back up `index.html` and `styles.css` to a temporary directory and tell the user where the backup is.

## Standard workflow

```bash
npm run preview   # browser preview; no PDF generation needed
npm run pdf       # generate resume.pdf
npm test          # unit tests + structural PDF checks
```

After any change:

1. Run `npm run pdf`.
2. Run `npm test`.
3. Check the page count and size, then render every page to images and inspect them:

   ```bash
   pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
   pdftoppm -png -r 150 resume.pdf /tmp/resume-check/page
   ```

4. Confirm the page count is within `data-pages`, the page size matches the CSS `@page size`, and there is no clipped text, orphaned heading, or split entry.
5. Confirm no continuation footer appears when `data-pages="1"`; it must appear on every page when the budget is greater than 1.
6. If the change was a template switch, compare the rendered pages against the template PDF.

## Inspecting a template

```bash
pdfinfo templates/<name>.pdf
pdffonts templates/<name>.pdf
pdftotext -layout templates/<name>.pdf -
pdftoppm -png -r 150 templates/<name>.pdf /tmp/template-check/page
```

- If your model cannot read PDFs directly, inspect the rendered PNG pages.
- Extract exact colors from the rendered images or from `pdftocairo -svg`. Do not guess.
- Record both the page count (`Pages:`) and the page size. Set `data-pages` to the template's page count.
- This project defaults to Letter; if a template is not Letter, ask the user whether to adopt the template's page size or keep Letter, then set the CSS `@page size` accordingly.
- If a template uses fonts that are not available locally, use a metrically compatible fallback and note it in the final report.

## Extracting content from the current resume

Read `index.html` and preserve:

- The `<html data-pages="...">` page budget
- The first `<h1>` — full name (in the current design it has `class="name"`)
- `.role` — target title
- `.contact` — phone, email, LinkedIn, GitHub, location
- Every `<h2>` section and its content, not only the original five: summary, experience, projects, education, skills, and any added section such as certifications, awards, publications, volunteer work, languages, or interests
- `.entry` blocks — title, dates, company/tech line, bullet list
- `.skills` list — skill categories

When switching templates, map all of this content into the new layout. If the new template lacks a section, keep the content somewhere sensible or ask the user before dropping it.

## Files not to create

- No `templates/<name>/index.html` or per-template CSS. Templates are PDFs only.
- No `profile/resume.json` or duplicate content files. `index.html` is the content source.
- No hand-edited `resume.pdf`.

## Environment

- Node.js 20+ (Node 22 recommended).
- `playwright-core` is installed. The PDF script uses an installed Chrome/Chromium; set `CHROME_PATH` if auto-detection fails.
- Poppler tools (`pdfinfo`, `pdftotext`, `pdffonts`, `pdftoppm`) are used for PDF inspection. If missing, install `poppler-utils`.
- Preview: `npm run preview` → http://127.0.0.1:4173. `PORT` and `HOST` environment variables are supported.

## Definition of done

- `npm test` passes.
- `resume.pdf` page count is within the `data-pages` budget and its size matches the CSS `@page size`.
- Every page has been rendered and inspected; no clipped text, orphaned headings, or split entries.
- A one-page resume has no continuation footer; a multi-page resume has `Page X of Y` on every page.
- The rendered PDF matches the intended template and content.
- No placeholder text or invented facts remain.
- Any trimmed, missing, or ambiguous content, and any budget change, is reported to the user.
