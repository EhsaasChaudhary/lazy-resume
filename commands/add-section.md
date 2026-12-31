# Add a resume section

Argument: the section to add, where it goes, and optionally its content.

Examples:

- `Certifications after Education`
- `Publications between Projects and Education`
- `Languages before Technical Skills`
- `Interests at the end`

Goal: insert a user-supplied section into `index.html` at the requested position, raise the page budget so it fits, and leave the project verified.

## 1. Inspect the current resume

- Read `index.html` and `commands/section-catalog.md`.
- List the existing `<h2>` headings in document order.
- Identify the active section and entry classes by reading the nearest existing section. The catalog snippets match the default `classic-burgundy` design; a rebuilt template may use different classes.
- If the requested section is in the catalog, note its recommended placement and content pattern, but treat them as suggestions.

## 2. Resolve the placement

Accept these forms:

- `before <section>` — immediately before the named section.
- `after <section>` — immediately after the named section.
- `between <section> and <section>` — between two sections that must be adjacent in the current order.
- `at the end` — as the last section inside `<main>`.

Rules:

- Match anchor names case-insensitively and ignore surrounding whitespace.
- For `between`, confirm the two anchors are adjacent. If they are not, list the current sections and ask the user to choose.
- If an anchor is missing, list the current sections and stop. Do not guess.
- If multiple headings match an anchor, ask which one is meant.
- If the placement is omitted, ask for it. If the catalog has a recommended placement, offer it as a suggestion.
- Never reorder existing sections to make a placement work.

## 3. Check for duplicates

If a section with the same heading already exists, ask whether to:

- merge the new content into the existing section,
- rename the new section, or
- cancel.

Never create a duplicate heading silently.

## 4. Collect the content

- Choose a content pattern from `commands/section-catalog.md`, or ask the user for a custom shape.
- Collect every field the section needs: titles, dates, issuers, organizations, locations, links, metrics, and descriptions.
- Use only content the user supplied. Never invent dates, issuers, metrics, links, or claims. If a field is missing, ask for it.
- If the user provides a block of text, structure it into the chosen pattern without adding facts.
- Escape HTML entities (`&`, `<`, `>`, `"`, `'`) in the content.

## 5. Back up

Copy `index.html` to a temporary directory and tell the user the backup path, for example:

```bash
mkdir -p /tmp/resume-add-section-backup
cp index.html /tmp/resume-add-section-backup/index.html
```

Do not change the design. Reuse the active design's existing classes. If the rendered pages overflow only because print spacing is tight, minimal print-only adjustments in `styles.css` are allowed; keep screen styles unchanged and report any adjustment.

## 6. Insert the section

- Add a new `<section class="section">` at the resolved position.
- Keep the section heading as `<h2>` and any entry titles as `<h3>`.
- Mirror the markup and classes of the nearest existing section when the catalog pattern does not match the active design.
- Set `data-pages` on `<html>` to `max(current, 2)`. Read the current value first; never lower it.
- Keep the content free of placeholder text.

## 7. Render and auto-raise the budget

```bash
npm run pdf
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
```

- If the actual page count exceeds `data-pages`, raise `data-pages` to the actual count, re-render, and report the old and new budget.
- The continuation footer appears automatically because the budget is greater than 1.
- Render every page and inspect them:

```bash
mkdir -p /tmp/resume-check-add-section
pdftoppm -png -r 150 resume.pdf /tmp/resume-check-add-section/page
```

Check every page for overflow, clipped text, orphaned section headings, and entries split across pages. If spacing needs adjusting, prefer minimal print-only rules in `styles.css`; do not remove user content.

## 8. Verify

```bash
npm test
```

Every check must pass. If a check fails, fix the section markup or content — do not weaken the verifier. If the failure reveals a real design problem, report it instead of hiding it.

## 9. Report

- Section added and where it was placed
- Page count and page budget before and after
- Page size
- Content supplied by the user
- Any structural or spacing adjustments
- Backup path
