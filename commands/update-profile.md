# Update the resume profile

Goal: replace the demo content in `index.html` with the user's real details while preserving the current design.

## 1. Inspect the current state

- Read `index.html`.
- Check whether it still contains the demo persona (for example: Aarav Mehta, NovaMind AI, PixelForge, VIT Vellore, Atlas, Pulse).
- Back up `index.html` to a temporary directory and tell the user where the backup is.
- Do not change `styles.css`.

## 2. Collect the details

If the user supplied details in the command or a pasted message, use them. Otherwise ask for them one section at a time:

- **Identity** — full name, target title, phone, email, LinkedIn, GitHub, location
- **Summary** — 2–4 lines covering years of experience, focus, and measurable impact
- **Experience** — for each role: title, company, location, start/end dates, and 3–5 bullets with metrics
- **Projects** — name, dates, tech stack, and 1–3 bullets each
- **Education** — school, degree, location, dates, honors, and relevant coursework
- **Skills** — categories and tools

Ask for anything missing. Do not invent facts, employers, dates, or metrics.

## 3. Apply the content

- Update the first `<h1>` (the name), `.role`, `.contact`, `.summary`, every `.entry`, and the `.skills` list in `index.html`.
- Update the `<title>` and meta description.
- Keep the existing section order, structure, and styling.
- Escape HTML entities correctly.
- Keep contact links valid: `tel:`, `mailto:`, and `https://`.
- Preserve the demo layout; content-only changes must not alter `styles.css`.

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
- If the PDF exceeds `data-pages`, raise `data-pages` to the actual page count and report the old and new budget. Never lower the budget automatically.
- If content needs more pages than desired, suggest cuts or rephrase bullets. Ask before removing substantive facts.

## 5. Report

- What was updated
- Missing or uncertain fields
- Page count, page budget, and page size
- Any content trimmed or rephrased
- Any budget change
- Backup path
