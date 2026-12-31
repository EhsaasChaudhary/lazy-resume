# Import an existing resume

Argument: path to an existing resume file — PDF, DOCX, TXT, Markdown, or image.

Goal: extract content from the source and apply it to the current `index.html` design. Do not change `styles.css`.

## 1. Resolve the source

- Trim the path and check that the file exists. If no path is given, ask for one.
- Do not modify the source file.

Extraction methods:

- **PDF** — `pdfinfo`, `pdftotext -layout`, then `pdftoppm -png -r 150` and inspect the pages for multi-column layouts.
- **DOCX** — try `pandoc`, then `libreoffice --headless --convert-to txt`, then `unzip -p <file> word/document.xml` with tags stripped. If none work, ask the user for a PDF or text export.
- **TXT / Markdown** — read directly.
- **Image** — inspect the image. Use `tesseract` for OCR if available; otherwise transcribe visually.
- **URL** — fetch it if the agent has network access; otherwise ask for a local copy.

## 2. Parse and map

Extract:

- Identity: name, target title, phone, email, LinkedIn, GitHub, location
- Summary
- Experience: title, company, location, dates, bullets
- Projects: name, dates, tech stack, bullets
- Education: school, degree, location, dates, honors, coursework
- Skills
- Any other sections present in the source, such as certifications, awards, publications, patents, volunteer work, leadership, open source, speaking, professional development, languages, interests, or coursework

Preserve facts exactly — dates, companies, titles, metrics, and contact details. Do not invent or "improve" anything.

Show a short mapping summary:

- What was found
- Which current section it will go into
- What is missing or ambiguous

If the current `index.html` contains real data rather than the demo persona, ask for confirmation before overwriting. Back up `index.html` to a temporary directory and tell the user where it is.

## 3. Apply the content

- Update only `index.html` content, `<title>`, and the meta description.
- Do not change `styles.css` or the design.
- Map content into matching existing sections first.
- If the source has a standard section the resume lacks, offer to add it with `/add-section` and `commands/section-catalog.md`. Ask before inserting; do not add sections silently.
- Set `data-pages` to at least 2 when a section is added, following `/add-section`.
- Keep semantic, ATS-friendly HTML and valid contact links. Section headings stay `<h2>` and entry titles stay `<h3>`.

## 4. Verify

```bash
npm run pdf
npm test
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
mkdir -p /tmp/resume-check
pdftoppm -png -r 150 resume.pdf /tmp/resume-check/page
```

- Confirm the PDF page count is within the current `data-pages` budget and the page size matches the CSS `@page size`.
- Inspect every rendered page for overflow, clipped text, orphaned headings, and awkward line breaks.
- If the PDF exceeds `data-pages`, raise `data-pages` to the actual page count, re-render, and report the old and new budget. Never lower the budget automatically.
- If content needs more pages than desired, rephrase or tighten spacing. Ask before removing substantive facts, and report anything removed.

## 5. Report

- Source file
- Sections imported and any sections added
- Missing or ambiguous fields
- Content trimmed or rephrased
- Page count, page budget, and page size
- Any budget change
- Backup path
