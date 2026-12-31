import test from "node:test";
import assert from "node:assert/strict";
import {
  parsePageBudget,
  extractSectionHeadings,
  extractName,
  parseCssPageSize,
  pageCountWithinBudget,
  buildFooterTemplate,
  hasContactLink,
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

test("parsePageBudget reads an unquoted attribute", () => {
  assert.equal(parsePageBudget("<html data-pages=2></html>"), 2);
});

test("parsePageBudget ignores a commented-out html tag", () => {
  assert.equal(
    parsePageBudget('<!-- <html data-pages="9"> --><html data-pages="2"></html>'),
    2
  );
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

test("extractSectionHeadings ignores HTML comments", () => {
  const html = `
    <main>
      <!-- <h2>Hidden</h2> -->
      <section><h2>Real</h2></section>
    </main>`;
  assert.deepEqual(extractSectionHeadings(html), ["Real"]);
});

test("extractName reads the first h1", () => {
  const html = '<h1 class="name">Aarav <span>Mehta</span></h1><h1>Other</h1>';
  assert.equal(extractName(html), "Aarav Mehta");
});

test("extractName ignores a commented-out h1", () => {
  const html = '<!-- <h1>Hidden</h1> --><h1>Real Name</h1>';
  assert.equal(extractName(html), "Real Name");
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

test("parseCssPageSize ignores CSS comments", () => {
  assert.deepEqual(parseCssPageSize("@page { /* note */ size: A4; }"), {
    widthPt: 595.28,
    heightPt: 841.89,
    label: "A4",
  });
});

test("parseCssPageSize uses the last size declaration", () => {
  assert.deepEqual(
    parseCssPageSize("@page { size: auto; } @page { size: Letter; }"),
    { widthPt: 612, heightPt: 792, label: "Letter" }
  );
  assert.equal(
    parseCssPageSize("@page { size: Letter; } @page { size: auto; }"),
    null
  );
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

test("hasContactLink accepts either quote style and ignores comments", () => {
  assert.equal(hasContactLink('<a href="mailto:a@b.c">Email</a>'), true);
  assert.equal(hasContactLink("<a href='tel:+123'>Phone</a>"), true);
  assert.equal(
    hasContactLink('<!-- <a href="mailto:a@b.c">Email</a> --><p>None</p>'),
    false
  );
  assert.equal(hasContactLink('<a href="https://example.com">Site</a>'), false);
});
