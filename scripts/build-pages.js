"use strict";

// Հավաքում է կայքի դեմո տարբերակը GitHub Pages-ի համար (dist/)՝ npm run build:pages
const fs = require("fs");
const os = require("os");
const path = require("path");
const { openDb } = require("../server/db");
const { createRestaurants } = require("../server/restaurants");

const ROOT = path.join(__dirname, "..");
const BASE = "/table-book"; // պահոցի անունը github.io հասցեում
const SKIP = new Set(["admin.html", "admin.js"]);

// Ռեստորանները և սեղանները վերցնում ենք նույն սկզբնական բազայից, ինչ իրական կայքը
function demoData() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tablebook-pages-"));
  const db = openDb(dir);
  try {
    const { q, toJson } = createRestaurants(db);
    const list = q.active.all().map(toJson);
    return { base: BASE, restaurants: list, tables: Object.fromEntries(list.map(r => [r.id, q.tables.all(r.id)])) };
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function html(text) {
  return text
    .replace(/\b(href|src)="\/(?!\/)([^"]*)"/g, (_, attr, p) => `${attr}="${BASE}/${/^[\w-]+$/.test(p) ? p + ".html" : p}"`)
    .replace(`<script src="${BASE}/js/common.js">`, `<script src="${BASE}/js/demo-data.js"></script>\n<script src="${BASE}/js/demo.js"></script>\n$&`);
}

function build(out = path.join(ROOT, "dist")) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, "public"), out, { recursive: true, filter: f => !SKIP.has(path.basename(f)) });
  for (const f of fs.readdirSync(out).filter(f => f.endsWith(".html"))) {
    const file = path.join(out, f);
    fs.writeFileSync(file, html(fs.readFileSync(file, "utf8")));
  }
  const css = path.join(out, "css", "site.css");
  fs.writeFileSync(css, fs.readFileSync(css, "utf8").replace(/url\(\//g, `url(${BASE}/`));

  const util = fs.readFileSync(path.join(ROOT, "server", "util.js"), "utf8");
  fs.writeFileSync(path.join(out, "js", "demo-data.js"),
    `TB.demoData = ${JSON.stringify(demoData())};\nTB.demoUtil = (function (module) {\n${util}\nreturn module.exports;\n})({});\n`);
  fs.copyFileSync(path.join(ROOT, "demo", "demo.js"), path.join(out, "js", "demo.js"));
  return out;
}

module.exports = { build, BASE };
if (require.main === module) console.log(`Դեմոն պատրաստ է՝ ${build()}`);
