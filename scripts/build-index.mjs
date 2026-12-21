import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());
const decks = [
  { code: "BK01", title: "每天更新1%的自己", file: "decks/bk01-daily-1pct.html" },
  { code: "BK02", title: "不做小計劃：成就大事的37條人生法則", file: "decks/bk02-make-no-small-plans.html" }
];

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const index = [];

for (const d of decks) {
  const html = fs.readFileSync(path.join(root, d.file), "utf8");
  const slideMatches = html.match(/<section class="slide[\s\S]*?<\/section>/g) || [];
  console.log(`${d.code}: found ${slideMatches.length} slides`);

  slideMatches.forEach((sec, idx) => {
    const slideNum = idx + 1;
    const titleMatch = sec.match(/<h2 class="action-title"[^>]*>([\s\S]*?)<\/h2>|<h1[^>]*>([\s\S]*?)<\/h1>/);
    const title = stripTags((titleMatch && (titleMatch[1] || titleMatch[2])) || `P${slideNum}`);
    const chMatch = sec.match(/<span class="badge-ch"[^>]*>([\s\S]*?)<\/span>/);
    const kind = chMatch ? stripTags(chMatch[1]).split("｜")[0].trim() : "簡報";
    const text = stripTags(sec);
    index.push({
      book_code: d.code,
      book_title: d.title,
      slide_num: slideNum,
      kind,
      title,
      text,
      url: `${d.file}#slide=${slideNum}`
    });
  });

  // Verify every ../assets/... path exists
  const assetRefs = [...html.matchAll(/(?:src|href)="\.\.\/(assets\/[^"#]+)"/g)].map((m) => m[1]);
  for (const ref of assetRefs) {
    if (!fs.existsSync(path.join(root, ref))) {
      throw new Error(`MISSING ASSET in ${d.file}: ${ref}`);
    }
  }
}

fs.writeFileSync(path.join(root, "data/search-index.json"), JSON.stringify(index, null, 2), "utf8");

// Static books fallback
const books = [
  { code: "BK01", seq: 1, title: "每天更新1%的自己", author: "【日】名取芳彥", category: "內在穩態 × 微習慣", status: "published", deck_url: "decks/bk01-daily-1pct.html", slide_count: 14, duration_min: 10, svg_count: 5 },
  { code: "BK02", seq: 2, title: "不做小計劃：成就大事的37條人生法則", author: "【美】埃利奧特·比斯諾等 4 人", category: "外在突破 × 社群與格局", status: "published", deck_url: "decks/bk02-make-no-small-plans.html", slide_count: 14, duration_min: 10, svg_count: 5 },
  { code: "BK03", seq: 3, title: "高效能人士的8個活力法則", author: "【美】瑪麗·安德森", category: "身心活力 × 精力管理", status: "reserved", deck_url: "", slide_count: 0, duration_min: 10, svg_count: 0 },
  { code: "BK04", seq: 4, title: "10倍成長思維", author: "丹．蘇利文", category: "十倍跳躍 × 專注取捨", status: "reserved", deck_url: "", slide_count: 0, duration_min: 10, svg_count: 0 },
  { code: "BK05", seq: 5, title: "成功者的互利方程", author: "丹．蘇利文", category: "互利協作 × 價值共創", status: "reserved", deck_url: "", slide_count: 0, duration_min: 10, svg_count: 0 }
];
fs.writeFileSync(path.join(root, "data/books.json"), JSON.stringify(books, null, 2), "utf8");

// Security scan: ensure zero service_role keys or secrets
const filesToScan = ["index.html", "assets/js/config.js", "assets/js/auth.js", "assets/js/portal.js", "assets/js/deck.js", "decks/bk01-daily-1pct.html", "decks/bk02-make-no-small-plans.html"];
for (const f of filesToScan) {
  const txt = fs.readFileSync(path.join(root, f), "utf8");
  if (/service_role\s*[:=]|eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[^"]*c2VydmljZV9yb2xl/.test(txt)) {
    throw new Error(`SECURITY ALERT: possible secret in ${f}`);
  }
}

// Verify all SVG files exist and have valid opening/closing svg tag
const svgDir = path.join(root, "assets/svg");
const svgs = fs.readdirSync(svgDir).filter((f) => f.endsWith(".svg"));
for (const s of svgs) {
  const c = fs.readFileSync(path.join(svgDir, s), "utf8");
  if (!c.includes("<svg") || !c.includes("</svg>")) throw new Error(`INVALID SVG: ${s}`);
}

console.log(`Index built: ${index.length} entries | SVGs verified: ${svgs.length} | Security scan: PASS`);
