const PAGE_SIZES = {
  letter: { widthPt: 612, heightPt: 792, label: "Letter" },
  a4: { widthPt: 595.28, heightPt: 841.89, label: "A4" },
};

const stripHtmlComments = (value) => value.replace(/<!--[\s\S]*?-->/g, "");

const decodeEntities = (value) =>
  value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–");

export const stripHtml = (value) =>
  decodeEntities(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

export const normalizeText = (value) =>
  value.replace(/\s+/g, " ").trim().toLowerCase();

export function parsePageBudget(html) {
  const htmlTag = stripHtmlComments(html).match(/<html\b[^>]*>/i)?.[0] ?? "";
  const match = htmlTag.match(
    /\bdata-pages\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i
  );

  if (!match) return 1;

  const raw = (match[1] ?? match[2] ?? match[3] ?? "").trim();

  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(`data-pages must be a positive integer, got "${raw}"`);
  }

  return Number(raw);
}

export function hasContactLink(html) {
  return /href\s*=\s*["']\s*(?:mailto:|tel:)/i.test(stripHtmlComments(html));
}

export function extractSectionHeadings(html) {
  return [...stripHtmlComments(html).matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
    .map((match) => stripHtml(match[1]))
    .filter(Boolean);
}

export function extractName(html) {
  const match = stripHtmlComments(html).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  return match ? stripHtml(match[1]) : "";
}

const toPt = (value, unit) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;

  switch (unit.toLowerCase()) {
    case "pt":
      return number;
    case "in":
      return number * 72;
    case "mm":
      return (number * 72) / 25.4;
    default:
      return null;
  }
};

export function parseCssPageSize(css) {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, " ");
  const blocks = [...cleaned.matchAll(/@page\b[^{]*\{([\s\S]*?)\}/gi)];
  const sizes = [];

  for (const block of blocks) {
    for (const match of block[1].matchAll(/(?:^|;)\s*size\s*:\s*([^;]+)/gi)) {
      sizes.push(
        match[1].replace(/!important/i, "").replace(/\s+/g, " ").trim()
      );
    }
  }

  if (sizes.length === 0) return null;

  const value = sizes[sizes.length - 1];
  const named = PAGE_SIZES[value.toLowerCase()];

  if (named) return { ...named };

  const dimensions = value.match(
    /^([\d.]+)\s*(pt|in|mm)\s+([\d.]+)\s*(pt|in|mm)$/i
  );

  if (!dimensions) return null;

  const widthPt = toPt(dimensions[1], dimensions[2]);
  const heightPt = toPt(dimensions[3], dimensions[4]);

  if (widthPt === null || heightPt === null) return null;

  return { widthPt, heightPt, label: value };
}

export function pageCountWithinBudget(actual, budget) {
  return (
    Number.isInteger(actual) &&
    Number.isInteger(budget) &&
    actual >= 1 &&
    actual <= budget
  );
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildFooterTemplate(name) {
  return `<div style="width:100%;padding:0 0.6in;font-family:Arial,sans-serif;font-size:8pt;color:#777;display:flex;justify-content:space-between;"><span>${escapeHtml(
    name
  )}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;
}
