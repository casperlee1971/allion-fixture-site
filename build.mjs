// Build step for Netlify: turns content/*.json (edited in Decap CMS at /admin)
// into public/data/site.json, which the website reads. No npm packages needed.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const C = p => path.join(ROOT, "content", p);
const PUB = path.join(ROOT, "public");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const errors = [];
function readJson(file){
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch(e){ errors.push(`${path.relative(ROOT, file)}: ${e.message}`); return null; }
}
function readFolder(dir){
  if(!fs.existsSync(C(dir))) return [];
  return fs.readdirSync(C(dir)).filter(f => f.endsWith(".json")).sort().map(f => {
    const d = readJson(C(path.join(dir, f)));
    return d ? { id: f.replace(/\.json$/, ""), ...d } : null;
  }).filter(Boolean);
}
const strip = d => { const o = { ...d }; delete o.change_kind; delete o.change_note; return o; };
const fileSize = url => {
  if(!url || !url.startsWith("/")) return 0;
  try { return fs.statSync(path.join(PUB, decodeURIComponent(url))).size; } catch { return 0; }
};

const allProducts = readFolder("products");
const allArticles = readFolder("articles");
const settings = readJson(C("settings/site.json")) || {};
const wizard = readJson(C("settings/wizard.json")) || { steps: [] };
if(errors.length){ console.error("Content errors:\n" + errors.join("\n")); process.exit(1); }

const products = allProducts.filter(p => p.published !== false).map(p => {
  const o = strip(p);
  o.manuals = (o.manuals || []).map(m => ({ ...m, size: fileSize(m.file) }));
  return o;
});
const articles = allArticles.filter(a => a.published !== false).map(a => strip({ ...a, id: a.id }));

// Site-wide update log: every history entry of every item, newest first.
const log = [];
const push = (kind, name, link, item) => (item.history || []).forEach(h => log.push({ kind, name, link, v: h.v, date: h.date, note: h.note }));
products.forEach(p => push("product", `${p.model} ${p.name?.zh || ""}`.trim(), `#product-${p.id}`, p));
articles.forEach(a => push("article", a.title?.zh || a.title?.en || a.id, `#article-${a.id}`, a));
push("settings", "網站設定", "", settings);
push("wizard", "詢價精靈", "#contact", wizard);
log.sort((a, b) => String(b.date).localeCompare(String(a.date)));

// Site version: taken from content/settings/release.json when the content was
// exported from Allion Fixture Hub; otherwise package major.minor + number of updates.
const hubRelease = fs.existsSync(C("settings/release.json")) ? readJson(C("settings/release.json")) : null;
const [maj, min] = String(pkg.version).split(".");
const release = {
  version: hubRelease?.version || `${maj}.${min}.${log.length}`,
  exported: hubRelease?.exportedAt || "",
  built: new Date().toISOString(),
  commit: (process.env.COMMIT_REF || "").slice(0, 7),
  updated: log[0]?.date || ""
};

const out = { release, settings: strip(settings), wizard: strip(wizard), products, articles, log: log.slice(0, 200) };
fs.mkdirSync(path.join(PUB, "data"), { recursive: true });
fs.writeFileSync(path.join(PUB, "data", "site.json"), JSON.stringify(out));
console.log(`Built site v${release.version}: ${products.length} products, ${articles.length} articles, ${log.length} updates.`);
