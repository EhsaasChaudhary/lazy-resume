# Multi-page resumes and add-section — design spec

- **Status:** Draft for review
- **Date:** 2026-12-08
- **Project:** `/home/ehsaas.chaudhari/tempwork/resume`

## 1. Context

The project is currently a single-page, ATS-friendly HTML resume with a PDF exporter, a local preview server, and three AI-agent commands:

- `/use-template <name>`
- `/update-profile`
- `/import-resume`

`verify.mjs` hardcodes a one-page PDF and a fixed set of five section headings. The print CSS assumes a single `.page` container: vertical padding applies only to the first and last page fragments, there are no page-break rules, and pages after the first have no identification.

This spec adds automatic multi-page support driven by the active template and by section additions. It also adds a fourth command, `/add-section`, with a documented catalog of common resume sections.

## 2. Goals

1. Allow a resume to use more than one page without a manual page-count toggle.
2. Derive the page budget automatically from the template PDF's page count.
3. Automatically enable a multi-page budget when a new section is added to a one-page resume.
4. Add a `/add-section` command that inserts a user-supplied section at a requested position, including between two existing sections.
5. Document a broad set of predefined sections with content shapes, placement guidance, and HTML patterns.
6. Keep the existing one-page resume verified as one page; its content, typography, and layout remain intact, with only minor spacing adjustments if needed.
7. Keep verification meaningful for any user, not just the current sample persona.

## 3. Non-goals

- Removing, merging, or reordering existing sections. `/add-section` only adds.
- Generating resume facts. The user supplies all section content.
- A visual editor or a browser UI for page settings.
- Exact-page-count enforcement. The page count is a maximum budget.
- Automatic resume-length optimization or ATS scoring.
- Reworking the template extraction pipeline beyond page count, page size, and pagination.

## 4. Decisions from design discussion

| Question | Decision |
| --- | --- |
| Page-count rule | Budget/cap. Template page count is the maximum; content may use fewer pages. |
| New-section content | User supplies the content. The agent never invents facts. |
| Section catalog breadth | Broad standard set of 12 sections. |
| Page identification | `Name — Page X of Y` footer in multi-page mode; no footer in one-page mode. Contact details remain on page 1 only. |
| Budget overflow | Auto-raise to the rendered page count and report it. |
| Verification | Structural: every HTML section heading must appear in the PDF, plus name, contacts, and at least three sections. |

## 5. Page-budget model

### 5.1 Stored metadata

Add a `data-pages` attribute to the root element:

```html
<html lang="en" data-pages="1">
```

- `data-pages` is a positive integer and represents the **maximum** number of pages.
- A missing attribute is treated as `1` for backward compatibility.
- Invalid values cause `verify.mjs` to fail with a clear message.
- This is metadata, not content. It is edited only by commands, never by the person filling in resume content.

### 5.2 Automatic page budget rules

| Event | Budget behavior |
| --- | --- |
| `/use-template` | Set `data-pages` to the template PDF's page count. If the resume content needs more pages than the template, raise to the rendered count and report it. |
| `/add-section` | Set `data-pages` to at least `2` before rendering. If the rendered resume needs more, raise to the rendered count. |
| `/update-profile` | Preserve the current budget. If the rendered resume exceeds it, raise to the rendered count and report it. |
| `/import-resume` | Preserve the current budget. If the rendered resume exceeds it, raise to the rendered count and report it. |
| `npm run pdf` alone | Does not change `data-pages`; it only renders. |
| `npm test` | Fails if the rendered page count is below `1` or above `data-pages`. |

Commands must **never lower** the budget except during `/use-template`, which resets it to the new template's page count and then auto-raises if needed.

### 5.3 Page size

Page size follows the active CSS `@page` rule. The current project stays Letter. `/use-template` detects the template's page size and asks whether to adopt it when the template is not Letter; keeping the existing behavior avoids silently changing the layout. Once the size is chosen, `verify.mjs` compares the PDF page size against the CSS `@page size` instead of hardcoding Letter.

Supported values for verification:

- `Letter`
- `A4`
- Explicit `width height` in `in`, `pt`, or `mm`

## 6. Pagination layout

### 6.1 Print margins

Move vertical print spacing from the `.page` container into the page box:

```css
@media print {
  @page {
    size: Letter; /* or the active template size */
    margin: 21pt 57.6pt 28pt;
  }

  .page {
    width: auto;
    min-height: 0;
    margin: 0;
    padding: 0;
    box-shadow: none;
  }
}
```

This gives every page the same top, side, and bottom spacing. Screen styles remain unchanged. The current resume fills a page almost exactly, so the print block may tighten vertical section spacing slightly to keep it at one page while reserving the footer-safe 28pt bottom margin. Scope any such tightening to `@media print`; do not change the screen layout.

A probe with the installed Chrome and Playwright confirmed that CSS `@page` margins are honored and that the Playwright `margin` option is overridden by them. Use CSS margins only; do not pass a `margin` option to `page.pdf`.

### 6.2 Page-break rules

Add:

```css
.section h2 {
  break-after: avoid;
}

.entry {
  break-inside: avoid;
}

body {
  orphans: 2;
  widows: 2;
}
```

Do **not** apply `break-inside: avoid` to `.section`; long sections must be able to break between entries. A section heading must not be orphaned at the bottom of a page.

The exact selector placement may follow the active template's markup, but the behavior is required.

### 6.3 Continuation footer

`generate-pdf.mjs` enables Playwright's `displayHeaderFooter` only when `data-pages` is greater than `1`, and supplies a footer template:

```html
<div style="width: 100%; padding: 0 0.6in; font-family: Arial, sans-serif; font-size: 8pt; color: #777777; display: flex; justify-content: space-between;">
  <span>FULL NAME</span>
  <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
</div>
```

- The full name is read from the first `<h1>` in `index.html` and HTML-escaped.
- When enabled, the footer appears on every page, including page 1.
- In one-page mode (`data-pages="1"`), no footer is emitted, preserving the current look.
- Contact details are not repeated in the footer.
- The reserved bottom margin is large enough for the footer (28pt in the default layout).
- If the footer is not extractable by `pdftotext`, verification reports a warning rather than failing solely on footer extraction.

### 6.4 One-page compatibility

The current one-page resume has `data-pages="1"`, so no footer is emitted. It must still render as one page after the margin change. If the new bottom margin causes overflow, implementation must first tighten section/entry spacing; in multi-page mode, the footer margin may also be reduced. Content must not be removed without asking.

## 7. `/add-section` command

### 7.1 Files

- `commands/add-section.md` — canonical workflow.
- `commands/section-catalog.md` — predefined sections and patterns.
- `.opencode/commands/add-section.md` — OpenCode wrapper using `$ARGUMENTS`.
- `.claude/commands/add-section.md` — Claude wrapper using `$ARGUMENTS` and `argument-hint`.
- `AGENT.md` and `README.md` — list and describe the new command.

### 7.2 Command input

The user describes:

- **Which section** to add, for example `Certifications`, `Publications`, or a custom section name.
- **Where it goes**, using one of:
  - `before <section>`
  - `after <section>`
  - `between <section> and <section>`
  - `at the end`
- **The content** for the section. The command asks for missing fields and never fabricates them.

If placement is omitted, the command asks for it. If the catalog has a recommended placement, the command may offer it as a suggestion.

### 7.3 Workflow

1. Read `index.html` and list the existing section headings in document order.
2. Resolve placement:
   - Match anchors case-insensitively and ignore surrounding whitespace.
   - `between X and Y` requires X and Y to be adjacent in the current order. If not, list the sections and ask.
   - If an anchor is missing, list the sections and stop.
   - If multiple headings match, ask which one is meant.
3. If a section with the same heading already exists, ask whether to merge into it, rename the new section, or cancel.
4. Choose a content pattern from the catalog, or ask the user for a custom shape.
5. Collect all content fields. Never invent dates, issuers, metrics, links, or claims.
6. Back up `index.html` to a temporary directory and tell the user where it is.
7. Insert a new `<section class="section"><h2>…</h2>…</section>` at the resolved position.
8. Set `data-pages` to `max(current, 2)`.
9. Run `npm run pdf`.
10. Read the actual page count with `pdfinfo`. If it exceeds `data-pages`, raise `data-pages` to the actual count.
11. Render every page to PNG and inspect for overflow, clipped text, orphaned headings, and split entries.
12. Run `npm test`.
13. Report the section, placement, page count, budget change, content supplied, and backup path.

### 7.4 Placement examples

| User request | Result |
| --- | --- |
| `Add Certifications after Education` | Insert immediately after the Education section. |
| `Add Publications between Projects and Education` | Insert between those two sections, which must be adjacent. |
| `Add Languages before Technical Skills` | Insert immediately before Technical Skills. |
| `Add Interests at the end` | Insert as the last section inside `<main>`. |

## 8. Section catalog

`commands/section-catalog.md` documents 12 sections. Each entry includes:

- When to use it.
- Recommended placement.
- Content fields the user must provide.
- The HTML pattern, using the active design's classes.
- Whether it is compact or entry-based, so the user can anticipate page cost.

### 8.1 Sections

| Section | Recommended placement | Pattern |
| --- | --- | --- |
| Certifications | After Education or Technical Skills | Compact entry list |
| Awards & Honors | After Education or Work Experience | Compact entry list |
| Publications | After Projects or Education | Compact entry list |
| Patents | After Publications | Compact entry list |
| Volunteer Experience | After Work Experience | Entry list with bullets |
| Leadership & Activities | After Work Experience or Education | Entry list with bullets |
| Open Source | After Projects | Entry list with bullets |
| Speaking & Presentations | After Publications or Projects | Compact entry list |
| Professional Development | After Education or Certifications | Compact list |
| Languages | Near Technical Skills or at the end | Labeled list |
| Interests | At the end | Simple list |
| Coursework | Under or after Education | Simple list |

### 8.2 Reusable content patterns

1. **Paragraph** — `.summary`, for profile-like sections.
2. **Simple list** — `.bullets`, for short items such as coursework or interests.
3. **Labeled list** — `.bullets.skills` with `.skill-label`, for languages or grouped items.
4. **Compact entry list** — `.entry` with `.entry-head`, `.entry-title`, `.entry-dates`, and `.entry-sub`; no bullets.
5. **Entry list with bullets** — the same entry structure plus `.bullets`, for volunteer or leadership details.

### 8.3 Template adaptation

The snippets in the catalog match the default `classic-burgundy` design. When a rebuilt template uses different class names or markup, the command must inspect the nearest existing section and mirror its structure. Section headings must remain `<h2>` and entry titles `<h3>`. The catalog guides content shape and placement; it is not a blind copy-paste source.

## 9. Existing command changes

### 9.1 `/use-template`

- Read `Pages:` from `pdfinfo` and set `data-pages` to that number.
- Detect the page size. If the template is not Letter, ask whether to adopt it. Set the CSS `@page size` to the chosen size.
- Keep section headings as `<h2>` and entry titles as `<h3>` so structural verification can find sections.
- If the template has more than one page, rebuild the design with the pagination rules in section 6.
- Remove instructions to "fit one page". Replace them with "fit the template's page budget; auto-raise if content needs more".
- Compare the rendered pages against every template page, not only page 1.
- Report the page count, budget, and page size.

### 9.2 `/update-profile`

- Do not change `styles.css`.
- Respect the current `data-pages`.
- Render, inspect all pages, auto-raise on overflow, and report the old and new budget.

### 9.3 `/import-resume`

- Do not change `styles.css`.
- Respect the current `data-pages`.
- Render, inspect all pages, auto-raise on overflow, and report the old and new budget.
- If the source contains a standard section not present in the resume, offer to add it using `/add-section` and the catalog. Ask before inserting.

## 10. Verification

`verify.mjs` becomes structural and page-aware.

### 10.1 Checks

1. `index.html` and `styles.css` exist.
2. `data-pages` is a positive integer; missing means `1`.
3. The PDF exists and has between `1` and `data-pages` pages.
4. The PDF page size matches the CSS `@page size`.
5. The first `<h1>` exists and its text appears in the PDF.
6. At least one `mailto:` or `tel:` link exists.
7. Every `<h2>` section heading in `index.html` appears in the PDF text.
8. There are at least three section headings.
9. No known placeholder text remains.
10. In multi-page mode (`data-pages > 1`), check for the continuation footer text when extractable. A missing footer is a warning, not a hard failure.

### 10.2 Failure messages

- State the expected range and the actual page count.
- State the section heading that is missing from the PDF.
- State the expected and actual page size.
- State the invalid `data-pages` value.

### 10.3 What verification no longer does

- It no longer requires a fixed set of five section names.
- It no longer hardcodes Letter page size.
- It no longer requires exactly one page.

## 11. Testing and acceptance

### 11.1 Automated / command-level checks

1. Current one-page resume: `npm test` passes, PDF is one page, no footer is emitted.
2. Multi-page budget: setting `data-pages="2"` and rendering two pages passes, with `Page 1 of 2` and `Page 2 of 2` footer text.
3. Budget too low: a two-page PDF with `data-pages="1"` fails with a clear message.
4. Missing heading: an HTML section heading absent from the PDF fails.
5. Wrong page size: a Letter PDF with CSS `@page size: A4` fails.
6. Placeholder text: known placeholder strings fail.
7. A4 template: CSS `@page size: A4` and a matching PDF pass.

### 11.2 Feature-level checks

1. `/use-template` on a two-page template sets `data-pages="2"` automatically.
2. `/add-section` inserts a section at each supported placement: before, after, between adjacent sections, and at the end.
3. `/add-section` raises a one-page budget to two pages.
4. Adding content that renders three pages raises the budget to three and reports it.
5. A section with no matching catalog entry can be added using a chosen pattern.
6. Custom sections appear in the PDF and pass structural verification.
7. `/update-profile` and `/import-resume` auto-raise on overflow and never lower the budget.
8. Existing one-page content, visual design, links, and preview behavior remain intact.

### 11.3 Visual checks

- Page 1 matches the current design.
- Page 2+ has consistent margins and a footer.
- No entry is split across pages.
- No section heading is stranded at the bottom of a page.
- No text is clipped or overflowing.

## 12. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| New bottom margin pushes the current resume to two pages | Test immediately after the CSS change; tighten spacing or the bottom margin before changing content. |
| Playwright footer conflicts with CSS `@page` margins | Probed with the installed Chrome: CSS `@page` margins are honored, the Playwright `margin` option is overridden, and the footer renders. Use CSS margins only. |
| `pdftotext` does not extract footer text consistently | Treat footer extraction as a warning, not a hard failure. |
| Template rebuild renames classes, breaking catalog snippets | Catalog explicitly requires mirroring the active markup. |
| Auto-raising hides accidental bloat | Commands report old and new page counts; docs recommend reviewing page 2 for relevance. |
| Page size parsing varies between PDF tools | Accept a small tolerance and support Letter, A4, and explicit dimensions. |

## 13. Acceptance criteria

- A one-page template keeps `data-pages="1"`, emits no footer, and verifies as one page.
- A multi-page template sets `data-pages` to its page count automatically.
- Adding a section to a one-page resume enables a two-page budget automatically.
- Content that exceeds the budget raises it automatically and reports the change.
- `/add-section` supports before, after, between-adjacent, and end placement.
- The section catalog documents all 12 sections with placement, content fields, and HTML patterns.
- `npm test` validates page range, page size, all section headings, name, contacts, and placeholders.
- The current resume remains one page with no footer; its content, links, and typography are unchanged, with only minor spacing adjustments if needed.
- All four commands are discoverable in OpenCode and Claude Code, and portable through `commands/`.

## 14. Spec notes

- This project is not a git repository, so this spec cannot be committed. It is stored in the project for review.
- The spec deliberately separates page-budget metadata (`data-pages`) from resume content. No duplicate profile or content file is introduced.
