import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  parsePageBudget,
  extractSectionHeadings,
  extractName,
  parseCssPageSize,
  pageCountWithinBudget,
  normalizeText,
  hasContactLink,
} from "./verify-lib.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(root, "index.html");
const cssPath = path.join(root, "styles.css");
const pdfPath = path.join(root, "resume.pdf");

let failed = false;
const pass = (message) => console.log(`PASS  ${message}`);
const fail = (message) => {
  failed = true;
  console.error(`FAIL  ${message}`);
};

if (!fs.existsSync(htmlPath)) {
  fail("index.html is missing");
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, "utf8");
pass("index.html exists");

if (!fs.existsSync(cssPath)) {
  fail("styles.css is missing");
  process.exit(1);
}

const css = fs.readFileSync(cssPath, "utf8");
pass("styles.css exists");

let budget = null;

try {
  budget = parsePageBudget(html);
  pass(`page budget: ${budget}`);
} catch (error) {
  fail(error.message);
}

const expectedSize = parseCssPageSize(css);

if (expectedSize) {
  pass(
    `CSS page size: ${expectedSize.label} (${expectedSize.widthPt} x ${expectedSize.heightPt} pt)`
  );
} else {
  fail("could not parse a supported `@page { size: ... }` from styles.css");
}

if (!fs.existsSync(pdfPath)) {
  fail("resume.pdf is missing — run `npm run pdf`");
  process.exit(1);
}

let info;

try {
  info = execFileSync("pdfinfo", [pdfPath], { encoding: "utf8" });
} catch (error) {
  fail(`pdfinfo failed: ${error.message}`);
  process.exit(1);
}

const pages = Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);

if (!Number.isInteger(pages)) {
  fail("could not read the PDF page count");
} else if (budget !== null) {
  if (pageCountWithinBudget(pages, budget)) {
    pass(`PDF page count ${pages} is within the ${budget}-page budget`);
  } else {
    fail(
      `PDF page count is ${pages}, expected 1 to ${budget} page${budget === 1 ? "" : "s"}`
    );
  }
}

const sizeMatch = info.match(/^Page size:\s+([\d.]+)\s+x\s+([\d.]+)\s+pts/mi);

if (!sizeMatch) {
  fail("could not read the PDF page size");
} else if (expectedSize) {
  const actualWidth = Number(sizeMatch[1]);
  const actualHeight = Number(sizeMatch[2]);
  const sizeMatches =
    Math.abs(actualWidth - expectedSize.widthPt) <= 2 &&
    Math.abs(actualHeight - expectedSize.heightPt) <= 2;

  if (sizeMatches) {
    pass(
      `PDF page size is ${expectedSize.label} (${actualWidth} x ${actualHeight} pt)`
    );
  } else {
    fail(
      `PDF page size is ${actualWidth} x ${actualHeight} pt, expected ${expectedSize.label} (${expectedSize.widthPt} x ${expectedSize.heightPt} pt)`
    );
  }
}

let pdfTextRaw;

try {
  pdfTextRaw = execFileSync("pdftotext", [pdfPath, "-"], { encoding: "utf8" });
} catch (error) {
  fail(`pdftotext failed: ${error.message}`);
  process.exit(1);
}

const pdfText = normalizeText(pdfTextRaw);

const name = extractName(html);

if (!name) {
  fail("name not found in an <h1> heading");
} else if (pdfText.includes(normalizeText(name))) {
  pass(`PDF text includes name: ${name}`);
} else {
  fail(`PDF text missing name: ${name}`);
}

if (hasContactLink(html)) {
  pass("contact links present");
} else {
  fail("no mailto: or tel: contact links found");
}

const headings = extractSectionHeadings(html);

if (headings.length >= 3) {
  pass(`HTML has ${headings.length} section headings`);
} else {
  fail(`HTML has ${headings.length} section headings, expected at least 3`);
}

for (const heading of headings) {
  if (pdfText.includes(normalizeText(heading))) {
    pass(`PDF text includes section: ${heading}`);
  } else {
    fail(`PDF text missing section: ${heading}`);
  }
}

if (
  /lorem ipsum|enter job position|\b20XX\b|youremail@mail|carerreload|mindy sandler|company\s*\/\s*location/i.test(
    html
  )
) {
  fail("template placeholder text found in index.html");
} else {
  pass("no placeholder text");
}

if (budget !== null && budget > 1) {
  if (/page\s+\d+\s+of\s+\d+/i.test(pdfText)) {
    pass("PDF text includes the continuation footer");
  } else {
    console.warn(
      "WARN  continuation footer text not found; inspect the rendered pages manually"
    );
  }
}

if (failed) {
  console.error("\nVerification failed.");
  process.exit(1);
}

console.log("\nAll checks passed.");
