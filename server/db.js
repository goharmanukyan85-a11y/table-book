"use strict";

const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const seedDemo = require("./seed");

const SCHEMA = path.join(__dirname, "..", "db", "schema.sql");
const MIGRATIONS = path.join(__dirname, "..", "db", "migrations");

// Բացում է բազան (եթե չկա՝ ստեղծում է schema.sql-ից) և հերթով կիրառում դեռ չկիրառված միգրացիաները (հաշվիչը՝ PRAGMA user_version)
function openDb(dataDir) {
  fs.mkdirSync(path.join(dataDir, "uploads"), { recursive: true });
  const file = path.join(dataDir, "tablebook.db");
  const existed = fs.existsSync(file);
  const db = new Database(file);
  db.pragma("foreign_keys = ON");

  // Առաջին քայլը schema.sql-ն է, հետո՝ միգրացիաները (002_…, 003_…)
  const files = [SCHEMA, ...fs.readdirSync(MIGRATIONS).filter(f => f.endsWith(".sql")).sort().map(f => path.join(MIGRATIONS, f))];
  const current = db.pragma("user_version", { simple: true });

  if (current < files.length) {
    // Գոյություն ունեցող բազան փոփոխելուց առաջ պահում ենք պատճենը
    if (existed) {
      const backup = path.join(dataDir, `tablebook.backup-v${current}-${Date.now()}.db`);
      db.prepare("VACUUM INTO ?").run(backup);
      console.log(`Բազայի պատճենը՝ ${backup}`);
    }
    db.transaction(() => {
      for (let i = current; i < files.length; i++) {
        db.exec(fs.readFileSync(files[i], "utf8"));
        if (path.basename(files[i]).startsWith("002_")) seedDemo(db);
      }
      db.pragma(`user_version = ${files.length}`);
    }).immediate();
  }
  return db;
}

module.exports = { openDb };
