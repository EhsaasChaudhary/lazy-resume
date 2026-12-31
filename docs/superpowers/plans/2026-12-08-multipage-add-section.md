# Multi-page Resumes and Add-Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add automatic multi-page support driven by template page count and section additions, plus a `/add-section` command with a predefined section catalog.

**Architecture:** Store a page budget in `<html data-pages="N">`; commands set or raise it automatically. Print pagination moves to CSS `@page` margins with page-break rules and an optional Playwright footer. `verify.mjs` becomes structural and checks page range, page size, every section heading, name, contacts, and placeholders. A new `/add-section` command inserts user-supplied sections at validated positions using a documented catalog.

**Tech Stack:** Node.js 18+ (Node 22 available), `playwright-core`, installed Chrome, Poppler CLI (`pdfinfo`, `pdftotext`, `pdfunite`, `pdftoppm`), plain HTML/CSS, Node's built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-08-multipage-add-section-design.md`

## Global Constraints

- The project is **not a git repository**. Do not initialize one. Use `/tmp/opencode/` backups and verification checkpoints instead of commits.
- `data-pages` is a positive integer and a **maximum**, default `1` when missing.
- Never lower the page budget automatically. Only `/use-template` resets it to the new template's page count.
- Emit the `Name — Page X of Y` footer only when `data-pages > 1`. A one-page budget keeps the current footer-free look.
- Section headings must be `<h2>`; entry titles remain `<h3>`.
- Preserve all existing resume facts. Never invent dates, employers, titles, metrics, or links.
- Do not add npm dependencies.
- Keep the resume ATS-friendly: single column, real text, standard headings.
- Keep the current one-page resume at one page with no footer.
- Page size follows the CSS `@page size`; current project stays Letter.
- Do not create duplicate content or profile files. `index.html` remains the content source.
- Use CSS `@page` margins only. The probe confirmed Playwright's `margin` option is overridden by CSS, so do not pass `margin` to `page.pdf`.

## Review Focus

These are the failure modes most likely to hurt a user; each is pinned by a test in the owning task.

1. **Invalid or missing `data-pages`** — missing must default to `1`; `0`, negative, fractional, empty, or non-numeric values must fail with a clear message. Tested in Task 1 and Task 3.
2. **Rendered pages outside the budget** — a two-page PDF with `data-pages="1"` must fail with the expected range and actual count. Tested in Task 3 and Task 7.
3. **Section heading present in HTML but missing from the PDF** — verification must name the missing heading. Tested in Task 3.
4. **Page-size mismatch** — a Letter PDF with CSS `@page size: A4` must fail; a matching A4 PDF must pass. Tested in Task 1 and Task 3.
5. **One-page layout or footer regression** — the current resume must stay one page with no footer; a multi-page budget must produce `Page 1 of N` / `Page N of N`. Tested in Task 2 and Task 7.

---

### Task 1: Page-Budget Metadata and Verifier Utilities

**Files:**
- Modify: `index.html:2`
- Create: `verify-lib.mjs`
- Create: `verify.test.mjs`
- Modify: `package.json` scripts

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `parsePageBudget(html: string): number`
  - `extractSectionHeadings(html: string): string[]`
  - `extractName(html: string): string`
  - `parseCssPageSize(css: string): { widthPt: number; heightPt: number; label: string } | null`
  - `pageCountWithinBudget(actual: number, budget: number): boolean`
  - `buildFooterTemplate(name: string): string`
  - `normalizeText(value: string): string`
  - `stripHtml(value: string): string`
  - `escapeHtml(value: string): string`

- [ ] **Step 1: Write the failing tests**

Create `verify.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
  parsePageBudget,
  extractSectionHeadings,
  extractName,
  parseCssPageSize,
  pageCountWithinBudget,
  buildFooterTemplate,
} from "./verify-lib.mjs";

test("parsePageBudget defaults to 1", () => {
  assert.equal(parsePageBudget('<html lang="en"></html>'), 1);
});

test("parsePageBudget reads a positive integer", () => {
  assert.equal(parsePageBudget('<html data-pages="2"></html>'), 2);
});

test("parsePageBudget rejects invalid values", () => {
  for (const value of ["0", "-1", "1.5", "two", ""]) {
    assert.throws(
      () => parsePageBudget(`<html data-pages="${value}"></html>`),
      /data-pages/
    );
  }
});

test("extractSectionHeadings returns h2 headings in order", () => {
  const html = `
    <main>
      <section><h2>Summary</h2></section>
      <section><h2>Work <em>Experience</em></h2><h3>Engineer</h3></section>
      <section><h2>Education</h2></section>
    </main>`;
  assert.deepEqual(extractSectionHeadings(html), [
    "Summary",
    "Work Experience",
    "Education",
  ]);
});

test("extractName reads the first h1", () => {
  const html = '<h1 class="name">Aarav <span>Mehta</span></h1><h1>Other</h1>';
  assert.equal(extractName(html), "Aarav Mehta");
});

test("parseCssPageSize understands Letter, A4, and explicit dimensions", () => {
  assert.deepEqual(parseCssPageSize("@page { size: Letter; }"), {
    widthPt: 612,
    heightPt: 792,
    label: "Letter",
  });

  const a4 = parseCssPageSize("@page { size: A4; }");
  assert.equal(a4.label, "A4");
  assert.ok(Math.abs(a4.widthPt - 595.28) < 1);
  assert.ok(Math.abs(a4.heightPt - 841.89) < 1);

  assert.deepEqual(parseCssPageSize("@page { size: 8.5in 11in; }"), {
    widthPt: 612,
    heightPt: 792,
    label: "8.5in 11in",
  });
  assert.equal(parseCssPageSize("@page { size: auto; }"), null);
});

test("pageCountWithinBudget enforces the 1..budget range", () => {
  assert.equal(pageCountWithinBudget(1, 1), true);
  assert.equal(pageCountWithinBudget(2, 2), true);
  assert.equal(pageCountWithinBudget(1, 2), true);
  assert.equal(pageCountWithinBudget(2, 1), false);
  assert.equal(pageCountWithinBudget(0, 1), false);
});

test("buildFooterTemplate escapes the name and includes page counters", () => {
  const footer = buildFooterTemplate("A&B <Test>");
  assert.match(footer, /A&amp;B &lt;Test&gt;/);
  assert.match(footer, /class="pageNumber"/);
  assert.match(footer, /class="totalPages"/);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test verify.test.mjs`

Expected: FAIL with `Cannot find module './verify-lib.mjs'`.

- [ ] **Step 3: Implement `verify-lib.mjs`**

Implement the exported functions:

- `parsePageBudget` reads `data-pages` from the `<html>` tag. Missing attribute returns `1`. Validate with `/^[1-9]\d*$/`; otherwise throw `Error` with `data-pages` in the message.
- `stripHtml` removes tags, decodes `&nbsp;`, `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, `&mdash;`, `&ndash;`, and collapses whitespace.
- `normalizeText` lowercases and collapses whitespace.
- `extractSectionHeadings` returns the text of every `<h2>` in document order, ignoring empty results.
- `extractName` returns the text of the first `<h1>`.
- `parseCssPageSize` finds the `size:` declaration in `@page`. Support `Letter` (612 × 792 pt), `A4` (595.28 × 841.89 pt), and two explicit lengths in `in`, `pt`, or `mm`. Return `null` for unsupported values.
- `pageCountWithinBudget` returns `actual >= 1 && actual <= budget`.
- `escapeHtml` escapes `&`, `<`, `>`, `"`, and `'`.
- `buildFooterTemplate` returns the footer HTML used by Task 2, with the escaped name and the `pageNumber` / `totalPages` classes.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test verify.test.mjs`

Expected: all tests pass.

- [ ] **Step 5: Add page metadata and update scripts**

Change `index.html` line 2 to:

```html
<html lang="en" data-pages="1">
```

Update `package.json` scripts:

```json
"test": "node --test verify.test.mjs && node verify.mjs",
"verify": "node verify.mjs",
"preview": "node preview.mjs",
"pdf": "node generate-pdf.mjs"
```

- [ ] **Step 6: Run the full current suite**

Run: `npm test`

Expected: unit tests pass, then the existing `verify.mjs` prints all PASS lines.

- [ ] **Step 7: Checkpoint**

No commit (no git repo). Record the passing output and continue.

---

### Task 2: Pagination Layout and Continuation Footer

**Files:**
- Modify: `styles.css` print section
- Modify: `generate-pdf.mjs`

**Interfaces:**
- Consumes: `parsePageBudget`, `extractName`, `buildFooterTemplate` from Task 1.
- Produces: multi-page print behavior and footer output.

- [ ] **Step 1: Update print CSS**

In the `@media print` block of `styles.css`, replace the `@page` and `.page` rules with:

```css
@page {
  size: Letter;
  margin: 21pt 57.6pt 28pt;
}

.page {
  width: auto;
  min-height: 0;
  margin: 0;
  padding: 0;
  box-shadow: none;
}
```

Inside the same `@media print` block, add:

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

Do not put `break-inside: avoid` on `.section`.

- [ ] **Step 2: Add the footer to the PDF renderer**

In `generate-pdf.mjs`:

- Read `index.html` with `fs.readFileSync(htmlPath, "utf8")`.
- Import `parsePageBudget`, `extractName`, and `buildFooterTemplate` from `./verify-lib.mjs`.
- Set `const budget = parsePageBudget(html);` and `const name = extractName(html) || "Resume";`. If `parsePageBudget` throws, print the error message and exit `1`.
- Set `const multiPage = budget > 1;`.
- Extend the `page.pdf` call with `displayHeaderFooter: multiPage` and `footerTemplate: multiPage ? buildFooterTemplate(name) : undefined`.
- Do **not** pass a `margin` option. CSS `@page` margins are honored; Playwright's margin option is overridden.

- [ ] **Step 3: Verify the current one-page output**

Run:

```bash
npm run pdf
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
pdftotext resume.pdf - | grep -c 'Page 1 of' || true
mkdir -p /tmp/opencode/resume-check
pdftoppm -png -r 150 resume.pdf /tmp/opencode/resume-check/page
```

Expected: `Pages: 1`, Letter size, no `Page 1 of` text, and no visible footer on the rendered page.

- [ ] **Step 4: Verify footer behavior with a multi-page budget**

Temporarily change `index.html` to `data-pages="2"`, then run:

```bash
npm run pdf
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
pdftotext resume.pdf - | grep 'Page 1 of'
pdftoppm -png -r 150 resume.pdf /tmp/opencode/resume-check/footer
```

Expected: the rendered content is still one page, the footer reads `Page 1 of 1`, and the footer is visible at the bottom. Restore `data-pages="1"` and run `npm run pdf` again.

- [ ] **Step 5: Handle one-page overflow**

If the current one-page resume becomes two pages after the margin change, reduce section/entry spacing or the bottom margin until it is one page again. Do not remove content.

- [ ] **Step 6: Run the suite**

Run: `npm test`

Expected: all checks pass and the PDF is one page.

- [ ] **Step 7: Checkpoint**

No commit. Record the one-page and footer outputs.

---

### Task 3: Structural, Page-Aware Verification

**Files:**
- Modify: `verify.mjs`

**Interfaces:**
- Consumes: all exports from `verify-lib.mjs`.
- Produces: `npm test` behavior described in spec §10.

- [ ] **Step 1: Rewrite `verify.mjs`**

Use `verify-lib.mjs` for parsing and checks. The script must:

1. Read `index.html`, `styles.css`, and `resume.pdf`.
2. Parse `data-pages`; missing means `1`. Catch parse errors and print a `FAIL` line instead of a stack trace.
3. Run `pdfinfo` and parse `Pages:` and `Page size:`.
4. Fail unless `pageCountWithinBudget(pages, budget)`.
5. Parse the CSS `@page size`; fail if unsupported. Compare the PDF width and height within 2 pt.
6. Extract the first `<h1>` and require its normalized text in the normalized PDF text.
7. Require at least one `mailto:` or `tel:` link.
8. Extract every `<h2>` heading; fail if there are fewer than three; require each normalized heading in the normalized PDF text.
9. Fail on the existing placeholder patterns.
10. If `budget > 1`, check for `Page \d+ of \d+` in the PDF text. If absent, print a `WARN` but do not fail.
11. Print `PASS` / `FAIL` lines and exit non-zero on failure.

Keep the current output style: `PASS  message`, `FAIL  message`, and `All checks passed.` at the end.

- [ ] **Step 2: Verify the current resume**

Run: `npm test`

Expected: unit tests pass; every check passes; PDF is one page.

- [ ] **Step 3: Verify the page-budget failure path**

Run:

```bash
cp resume.pdf /tmp/opencode/resume-one-page.pdf
pdfunite resume.pdf resume.pdf /tmp/opencode/resume-two-page.pdf
cp /tmp/opencode/resume-two-page.pdf resume.pdf
npm test
```

Expected: FAIL with a message showing 2 actual pages and a 1-page budget. Restore with `cp /tmp/opencode/resume-one-page.pdf resume.pdf`, then run `npm test` and confirm it passes.

- [ ] **Step 4: Verify the missing-heading failure path**

Back up `index.html`, change the `Projects` heading to `Selected Projects` without regenerating the PDF, then run `npm test`.

Expected: FAIL naming `Selected Projects` as missing from the PDF. Restore the backup, run `npm run pdf`, then `npm test` and confirm it passes.

- [ ] **Step 5: Verify the page-size failure path**

Back up `styles.css`, change `size: Letter` to `size: A4` without regenerating the PDF, then run `npm test`.

Expected: FAIL with the expected and actual page sizes. Restore the backup, run `npm run pdf`, then `npm test` and confirm it passes.

- [ ] **Step 6: Checkpoint**

No commit. Record the negative-test outputs and the restored passing state.

---

### Task 4: Update `/use-template`

**Files:**
- Modify: `commands/use-template.md`

**Interfaces:**
- Consumes: the page-budget model and pagination rules from Tasks 1–3.
- Produces: command instructions that set page budget and page size automatically.

- [ ] **Step 1: Update the goal and inspection steps**

- Change the goal from "one-page Letter PDF" to "a Letter or template-sized PDF within the template's page budget".
- In the `pdfinfo` inspection, record both `Pages:` and `Page size:`.
- In the design rebuild, set `data-pages` to the template page count.
- Detect the template page size; if it is not Letter, ask whether to adopt it, then set CSS `@page size` accordingly.
- Keep section headings as `<h2>` and entry titles as `<h3>`.
- If the template has multiple pages, add the pagination rules from spec §6.
- Remove "Fit one page" and replace it with "Fit the template's page budget; auto-raise if content needs more."

- [ ] **Step 2: Update verification and reporting**

- Check the rendered page count is within the budget, not exactly one.
- Inspect every rendered page, not only page 1.
- If the PDF needs more pages than the template, raise `data-pages`, re-render, and report the change.
- Report page count, budget, page size, and any content mapping/trimming.

- [ ] **Step 3: Check for stale instructions**

Run:

```bash
grep -n -i 'one page\|exactly one\|fit one' commands/use-template.md
```

Expected: only references that explicitly describe a one-page template or a one-page resume; no instruction that forces every resume to one page.

- [ ] **Step 4: Checkpoint**

No commit. Note that the current `classic-burgundy.pdf` is one page, so the default path remains budget 1.

---

### Task 5: Add `/add-section` and the Section Catalog

**Files:**
- Create: `commands/add-section.md`
- Create: `commands/section-catalog.md`
- Create: `.opencode/commands/add-section.md`
- Create: `.claude/commands/add-section.md`

**Interfaces:**
- Consumes: the page-budget rules, pagination rules, and verification from Tasks 1–4.
- Produces: the fourth agent command and the documented catalog.

- [ ] **Step 1: Write the section catalog**

Create `commands/section-catalog.md` with:

- The 12 sections and exact recommended placements from spec §8.1.
- For each section: when to use it, fields to collect, content shape, and page cost.
- These reusable patterns, using the active design's classes:

```html
<!-- Paragraph -->
<section class="section">
  <h2>Section Name</h2>
  <p class="summary">One or two sentences.</p>
</section>

<!-- Simple list -->
<section class="section">
  <h2>Section Name</h2>
  <ul class="bullets">
    <li>Item</li>
  </ul>
</section>

<!-- Labeled list -->
<section class="section">
  <h2>Section Name</h2>
  <ul class="bullets skills">
    <li><span class="skill-label">Label:</span> Details</li>
  </ul>
</section>

<!-- Compact entry list -->
<section class="section">
  <h2>Section Name</h2>
  <article class="entry">
    <div class="entry-head">
      <h3 class="entry-title">Title</h3>
      <span class="entry-dates">Date</span>
    </div>
    <p class="entry-sub">Issuer / Venue / Organization</p>
  </article>
</section>

<!-- Entry list with bullets -->
<section class="section">
  <h2>Section Name</h2>
  <article class="entry">
    <div class="entry-head">
      <h3 class="entry-title">Role or Project</h3>
      <span class="entry-dates">Dates</span>
    </div>
    <p class="entry-sub">Organization / Location</p>
    <ul class="bullets">
      <li>User-supplied detail.</li>
    </ul>
  </article>
</section>
```

Add the template-adaptation rule from spec §8.3: mirror the active markup when classes differ, and keep section headings as `<h2>`.

- [ ] **Step 2: Write the canonical command**

Create `commands/add-section.md` following spec §7.3 exactly. Include:

- The four placement forms: before, after, between adjacent sections, at the end.
- The anchor resolution and ambiguity rules.
- The duplicate-heading prompt.
- The content-collection rule: user supplies facts; never invent.
- The backup step.
- The insertion step and `data-pages = max(current, 2)`.
- Render, inspect every page, auto-raise if actual pages exceed the budget.
- Run `npm test`.
- Report the section, placement, page count, budget change, content supplied, and backup path.

- [ ] **Step 3: Add the wrappers**

Create `.opencode/commands/add-section.md`:

```markdown
---
description: Add a new section to the resume at a chosen position
---

Read `commands/add-section.md` and follow it exactly. Section request: $ARGUMENTS
```

Create `.claude/commands/add-section.md`:

```markdown
---
description: Add a new section to the resume at a chosen position
argument-hint: <section> <before|after|between|end> <anchor>
---

Read `commands/add-section.md` and follow it exactly. Section request: $ARGUMENTS
```

- [ ] **Step 4: Check catalog completeness**

Run:

```bash
for name in Certifications "Awards & Honors" Publications Patents "Volunteer Experience" "Leadership & Activities" "Open Source" "Speaking & Presentations" "Professional Development" Languages Interests Coursework; do
  grep -q "$name" commands/section-catalog.md || echo "MISSING: $name"
done
```

Expected: no `MISSING` output.

- [ ] **Step 5: Exercise the add-section workflow**

Back up `index.html`. Add a temporary `Certifications` section after `Education` using test-only content:

- Heading: `Certifications`
- Entry: `Test Certification`, `Test Issuer`, `2026`

Set `data-pages="2"`, run `npm run pdf`, then:

```bash
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
pdftotext resume.pdf - | grep -n -A2 'Certifications'
npm test
```

Expected: `Certifications` appears after `Education` in the PDF, pages are within budget, and all checks pass. Restore `index.html`, run `npm run pdf`, and confirm the original one-page state.

- [ ] **Step 6: Checkpoint**

No commit. Record the catalog check and the temporary add-section result.

---

### Task 6: Update Content Commands and Documentation

**Files:**
- Modify: `commands/update-profile.md`
- Modify: `commands/import-resume.md`
- Modify: `AGENT.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: page-budget behavior, pagination, verification, and `/add-section`.
- Produces: consistent documentation and command instructions.

- [ ] **Step 1: Update `/update-profile`**

- Replace "exactly one Letter page" with "within the current page budget".
- Render and inspect every page.
- If the PDF exceeds `data-pages`, raise it to the actual count and report the old and new budget.
- Never lower the budget.
- Keep `styles.css` unchanged.

- [ ] **Step 2: Update `/import-resume`**

- Apply the same page-budget and all-pages inspection rules.
- If the source contains a standard section not present in the resume, offer to add it using `/add-section` and the catalog. Ask before inserting.
- Keep `styles.css` unchanged.

- [ ] **Step 3: Update `AGENT.md`**

- Project map: add `verify-lib.mjs`, `verify.test.mjs`, `commands/section-catalog.md`, `docs/superpowers/specs/`, and `docs/superpowers/plans/`.
- Commands: add `/add-section` and its catalog link.
- Source-of-truth rules: add `data-pages`, multi-page budgets, footer behavior, and the `<h2>` / `<h3>` requirement.
- Standard workflow: inspect every page; run `npm test`.
- Template inspection: record page count and page size.
- Extracting content: mention all sections, not only the original five.
- Definition of done: page count within budget, all pages inspected, no footer for one-page mode.

- [ ] **Step 4: Update `README.md`**

- Describe the project as single-page by default with automatic multi-page support.
- Add `/add-section` to the command table and mention the section catalog.
- Explain that templates set the page budget, and that adding a section enables a two-page budget.
- Update the files table for `verify-lib.mjs`, `verify.test.mjs`, `commands/section-catalog.md`, and the spec/plan docs.
- Update the verification description to mention page range, page size, and all section headings.

- [ ] **Step 5: Check for stale one-page language**

Run:

```bash
grep -rn -i 'exactly one page\|fit one page\|one-page PDF checks' AGENT.md README.md commands/*.md
```

Expected: no stale instruction. References to a "one-page default" or "one-page template" are allowed.

- [ ] **Step 6: Check documentation links**

Confirm every referenced path exists:

```bash
test -f commands/add-section.md
test -f commands/section-catalog.md
test -f verify-lib.mjs
test -f verify.test.mjs
test -f docs/superpowers/specs/2026-12-08-multipage-add-section-design.md
```

- [ ] **Step 7: Checkpoint**

No commit. Record the grep and link-check results.

---

### Task 7: End-to-End Multi-Page Validation and Cleanup

**Files:**
- No permanent file changes expected. Use backups and restore.

**Interfaces:**
- Consumes: all previous tasks.
- Produces: verified one-page and multi-page behavior.

- [ ] **Step 1: Verify the current one-page resume**

Run:

```bash
npm run pdf
npm test
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
pdftotext resume.pdf - | grep -c 'Page 1 of' || true
```

Expected: one page, Letter, no footer, all checks pass.

- [ ] **Step 2: Verify a real two-page resume**

Back up `index.html`, `styles.css`, and `resume.pdf`. Set `data-pages="2"`. Insert a temporary copy of the entire Projects `<section>` before `</main>` and change its heading to `Projects (Test Copy)`. Then:

```bash
npm run pdf
cp resume.pdf /tmp/opencode/resume-two-page.pdf
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
pdftotext resume.pdf - | grep -E 'Page 1 of 2|Page 2 of 2'
mkdir -p /tmp/opencode/resume-multipage
pdftoppm -png -r 150 resume.pdf /tmp/opencode/resume-multipage/page
npm test
```

Expected: exactly two pages, both footers present, no split entries or orphaned headings, and all checks pass. Restore the backups, run `npm run pdf`, and confirm one page again.

- [ ] **Step 3: Verify the budget failure and auto-raise sequence**

With the two-page PDF from Step 2 still available:

```bash
cp /tmp/opencode/resume-two-page.pdf resume.pdf
# set data-pages="1"
npm test   # expected: FAIL, 2 pages vs 1-page budget
# set data-pages="2"
npm test   # expected: PASS
```

Restore the one-page PDF and `data-pages="1"`.

- [ ] **Step 4: Verify A4 handling**

Back up `styles.css` and `resume.pdf`, change `@page size` to `A4`, run `npm run pdf`, and check:

```bash
pdfinfo resume.pdf | grep -E '^(Pages|Page size)'
npm test
```

Expected: A4 page size, page count within budget, all checks pass. Restore the backups and rerun `npm run pdf` and `npm test`.

- [ ] **Step 5: Verify the preview server**

Run the preview on a spare port:

```bash
PORT=4180 node preview.mjs >/tmp/opencode/preview-multipage.log 2>&1 &
PID=$!
sleep 1
curl -fsSI http://127.0.0.1:4180/ | head -5
curl -fsSI http://127.0.0.1:4180/resume.pdf | head -5
kill $PID
```

Expected: HTTP 200 for both the HTML and PDF.

- [ ] **Step 6: Final visual check**

Render the final page 1 and confirm:

- One page, no footer.
- Header, section rules, and typography match the current design.
- No clipped text or unexpected spacing change.

- [ ] **Step 7: Clean up**

Remove temporary files from `/tmp/opencode/` that are no longer needed. Confirm `git status` is not applicable (no repository). List any backup paths left for the user.

- [ ] **Step 8: Report**

Summarize:

- Files created and modified.
- Page budget behavior.
- Add-section command and catalog.
- Verification coverage.
- One-page and multi-page test results.
- Any content or spacing adjustments.
- Backup paths.

## Execution notes

- The one-page resume has about 4pt of slack at the original spacing, so a 28pt footer-safe bottom margin plus the footer cannot coexist with the original section rhythm. Print-only overrides now use `.section { padding-top: 14pt; }` and `.section + .section { margin-top: 10pt; padding-top: 12pt; }`; screen spacing stays at 18pt / 12pt / 16pt.
- A PDF geometry probe confirmed Chrome pins the footer roughly 24pt above the page edge. Bottom margins of 20pt or 22pt leave the footer touching full-page content; keep the print bottom margin at 28pt.
- `verify-lib.mjs` and the verifier are covered by Node unit tests and negative PDF checks. Markdown command and documentation edits were checked with the catalog grep, stale-language grep, and link checks in Tasks 4–6.
- Post-review hardening: the helpers now ignore HTML and CSS comments, accept unquoted `data-pages`, accept single- or double-quoted contact links, and use the last `@page` size declaration. The unit suite has 15 tests. The project now declares Node 20+, matching `playwright-core`'s engine requirement.
