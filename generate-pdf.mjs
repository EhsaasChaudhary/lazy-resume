import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import {
  parsePageBudget,
  extractName,
  buildFooterTemplate,
} from "./verify-lib.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(root, "index.html");
const pdfPath = path.join(root, "resume.pdf");

const candidates = [
  process.env.CHROME_PATH,
  "/opt/google/chrome/chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

const executablePath = candidates.find((candidate) => fs.existsSync(candidate));

if (!executablePath) {
  console.error(
    "Chrome/Chromium not found. Set CHROME_PATH to your browser executable and retry."
  );
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, "utf8");
let pageBudget;

try {
  pageBudget = parsePageBudget(html);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const name = extractName(html) || "Resume";
const multiPage = pageBudget > 1;

const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox"],
});

try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: pdfPath,
    format: "Letter",
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: multiPage,
    footerTemplate: multiPage ? buildFooterTemplate(name) : undefined,
  });
  console.log(`Wrote ${pdfPath}`);
} finally {
  await browser.close();
}
