"use strict";

// Օգտագործում՝ npm run make-admin -- name@example.com   (հանել դերը՝ ավելացնել --remove)
require("dotenv").config({ quiet: true });
const path = require("path");
const { openDb } = require("../server/db");

const args = process.argv.slice(2);
const role = args.includes("--remove") ? "user" : "admin";
const email = (args.find(a => !a.startsWith("--")) || "").trim().toLowerCase();
if (!email) {
  console.error("Գրեք էլ. փոստը՝ npm run make-admin -- name@example.com");
  process.exit(1);
}
const db = openDb(process.env.DATA_DIR || path.join(__dirname, "..", "data"));
const info = db.prepare("UPDATE users SET role = ? WHERE email = ?").run(role, email);
if (!info.changes) {
  console.error("Այս էլ. փոստով հաշիվ չկա։ Նախ գրանցվեք կայքում։");
  process.exitCode = 1;
} else {
  console.log(role === "admin" ? `${email} — այժմ ադմին է։` : `${email} — այլևս ադմին չէ։`);
}
db.close();
