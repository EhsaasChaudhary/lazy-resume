# Use a resume template

Argument: template name, with or without the `.pdf` extension.

Goal: rebuild `index.html` and `styles.css` from `templates/<name>.pdf` while preserving the current resume content, then leave the project verified as a Letter or template-sized PDF within the template's page budget.

## 1. Resolve the template

- Trim whitespace and remove a trailing `.pdf`.
- If the argument is empty, list `templates/*.pdf` and ask which one to use. Stop.
- Check that `templates/<name>.pdf` exists. If not, list the available templates and stop.
- Do not modify the template PDF.

## 2. Inspect the template

```bash
pdfinfo "templates/<name>.pdf"
pdffonts "templates/<name>.pdf"
pdftotext -layout "templates/<name>.pdf" -
mkdir -p /tmp/resume-template-<name>
pdftoppm -png -r 150 "templates/<name>.pdf" /tmp/resume-template-<name>/page
```

Read the rendered PNG pages. Record:

- Page count (`Pages:`), page size, margins, and content width
- Font families, weights, and sizes
- Accent, text, and rule colors — sample them from the rendered images or `pdftocairo -svg`; do not guess
- Section order and heading treatment
- Header layout, date alignment, bullet style, and rules
- Spacing rhythm between sections and entries

If your model cannot read PDFs directly, inspect the rendered PNGs. If a tool is missing, say so and use the closest available method.

## 3. Capture the current content

- Read `index.html`.
- Extract: name, role, contact links, summary, every experience entry (title, dates, company/location, bullets), projects (name, dates, tech stack, bullets), education, and skills.
- Preserve facts exactly — dates, companies, titles, metrics, and contact details. Do not invent or "improve" numbers.
- Back up `index.html` and `styles.css` to a temporary directory and tell the user where the backup is.

## 4. Rebuild the design

- Write a new `index.html` and `styles.css` that match the template's visual design.
- Keep semantic HTML and the same content sections, or map content sensibly if the template uses different sections.
- Keep the full name in the first `<h1>`, section headings as `<h2>`, and entry titles as `<h3>` so `npm test` can find them.
- Set `data-pages` on `<html>` to the template's page count. This is the maximum allowed, not a requirement to fill every page.
- Keep the preview toolbar (Print / Save as PDF and Download PDF) and hide it in print.
- Keep print rules that apply to every page: page-box margins (not container-only padding), `print-color-adjust: exact`, no toolbar in print.
- If the template is not Letter, ask the user whether to adopt the template's page size or keep Letter; set the CSS `@page size` to the chosen size.
- If the template has more than one page, add pagination rules: `break-inside: avoid` on entries and `break-after: avoid` on section headings. The continuation footer is already automatic in `generate-pdf.mjs` when `data-pages` is greater than 1.
- Keep links clickable and the resume ATS-friendly: single column, real text, standard headings.
- Fit the template's page budget. Adjust spacing and typography first; if content needs more pages than the template, raise `data-pages` and report it. Ask before removing substantive content.

## 5. Verify

```bash
npm run pdf
npm test
mkdir -p /tmp/resume-check
pdftoppm -png -r 150 resume.pdf /tmp/resume-check/page
```

Compare every rendered page with the template. Check:

- Page count is within the template's page budget
- Page size matches the chosen `@page size`
- No clipped or overflowing text
- No placeholder text
- Content is preserved
- The visual hierarchy and spacing match the template
- Multi-page templates have consistent margins and the continuation footer on every page

If the PDF exceeds the budget, raise `data-pages` to the actual page count, re-render, and report it. Do not remove content without asking.

## 6. Report

- Template used
- Files changed
- Page count, page budget, and page size
- Content preserved, mapped, or trimmed
- Fonts and colors used, including any fallbacks
- Backup path
