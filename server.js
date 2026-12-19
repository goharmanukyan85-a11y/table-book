"use strict";

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");

if (!process.env.SESSION_SECRET) {
  console.error("SESSION_SECRET-ը բացակայում է։ Պատճենեք .env.example-ը որպես .env և լրացրեք SESSION_SECRET-ը։");
  process.exit(1);
}

// ---------- Տվյալների բազա (մեկ ֆայլ՝ data/tablebook.db) ----------
const dataDir = path.join(__dirname, "data");
const dbFile = path.join(dataDir, "tablebook.db");
const schemaFile = path.join(__dirname, "db", "schema.sql");
fs.mkdirSync(dataDir, { recursive: true });
const dbIsNew = !fs.existsSync(dbFile);
const db = new Database(dbFile);
// Առաջին գործարկմանը բազան ստեղծվում է db/schema.sql-ից
if (dbIsNew) db.exec(fs.readFileSync(schemaFile, "utf8"));

// Բոլոր հարցումները պարամետրացված են (prepared statements)
const q = {
  byEmail: db.prepare("SELECT id, password_hash FROM users WHERE email = ?"),
  byId: db.prepare("SELECT first_name, last_name, email, telephone FROM users WHERE id = ?"),
  insert: db.prepare(
    "INSERT INTO users (first_name, last_name, email, telephone, password_hash) VALUES (?, ?, ?, ?, ?)"
  )
};

// ---------- Ստուգումներ (սերվերի կողմից) ----------
const MSG = {
  firstName: "Գրեք ձեր անունը",
  lastName: "Գրեք ձեր ազգանունը",
  email: "Գրեք ճիշտ էլ. փոստ",
  telephone: "Գրեք ճիշտ հեռախոսահամար",
  password: "Գաղտնաբառը պետք է ունենա առնվազն 8 նիշ",
  passwordMax: "Գաղտնաբառը չպետք է գերազանցի 72 բայթը",
  emailTaken: "Այս էլ. փոստով հաշիվ արդեն կա",
  badLogin: "Էլ. փոստը կամ գաղտնաբառը սխալ է"
};

const str = v => (typeof v === "string" ? v : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s-]+$/;

function validateRegistration(body) {
  const firstName = str(body.firstName).trim();
  const lastName = str(body.lastName).trim();
  const email = str(body.email).trim().toLowerCase();
  const telephone = str(body.telephone).trim();
  const password = str(body.password);
  const errors = {};

  if (!firstName || firstName.length > 60) errors.firstName = MSG.firstName;
  if (!lastName || lastName.length > 60) errors.lastName = MSG.lastName;
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = MSG.email;
  const digits = telephone.replace(/\D/g, "").length;
  if (!PHONE_RE.test(telephone) || digits < 8 || digits > 15) errors.telephone = MSG.telephone;
  if (password.length < 8) errors.password = MSG.password;
  else if (Buffer.byteLength(password, "utf8") > 72) errors.password = MSG.passwordMax; // bcrypt-ի սահմանափակում

  return { values: { firstName, lastName, email, telephone, password }, errors };
}

// Մուտքի ժամանակ անհայտ էլ. փոստի դեպքում էլ կատարում ենք հեշի համեմատում՝ պատասխանի ժամանակը չտարբերվելու համար
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

// ---------- Սերվեր ----------
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(
  session({
    name: "tb.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000 }
  })
);
app.use("/api", (req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

// Նոր սեսիա՝ մուտքից հետո (session fixation-ից պաշտպանվելու համար)
function logIn(req, userId, done) {
  req.session.regenerate(err => {
    if (err) return done(err);
    req.session.userId = userId;
    req.session.save(done);
  });
}

app.post("/api/register", async (req, res, next) => {
  try {
    const { values, errors } = validateRegistration(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    if (q.byEmail.get(values.email)) return res.status(409).json({ errors: { email: MSG.emailTaken } });

    const hash = await bcrypt.hash(values.password, 10);
    let info;
    try {
      info = q.insert.run(values.firstName, values.lastName, values.email, values.telephone, hash);
    } catch (e) {
      // Եզակիության խախտում (օրինակ՝ միաժամանակյա երկու հարցում)
      if (e && String(e.code).startsWith("SQLITE_CONSTRAINT")) {
        return res.status(409).json({ errors: { email: MSG.emailTaken } });
      }
      throw e;
    }
    logIn(req, Number(info.lastInsertRowid), err => (err ? next(err) : res.status(201).json({ ok: true })));
  } catch (err) { next(err); }
});

app.post("/api/login", async (req, res, next) => {
  try {
    const email = str((req.body || {}).email).trim().toLowerCase();
    const password = str((req.body || {}).password);
    const user = q.byEmail.get(email);
    const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
    // Նույն սխալը՝ անկախ նրանից՝ էլ. փոստն է սխալ, թե գաղտնաբառը
    if (!user || !ok) return res.status(401).json({ errors: { password: MSG.badLogin } });
    logIn(req, user.id, err => (err ? next(err) : res.json({ ok: true })));
  } catch (err) { next(err); }
});

// Ընթացիկ օգտատիրոջ վիճակը (առանց գաղտնաբառի և հեշի)
app.get("/api/me", (req, res) => {
  const row = req.session.userId ? q.byId.get(req.session.userId) : null;
  if (!row) {
    if (req.session.userId) req.session.destroy(() => {});
    return res.json({ authenticated: false });
  }
  res.json({
    authenticated: true,
    user: { firstName: row.first_name, lastName: row.last_name, email: row.email, telephone: row.telephone }
  });
});

app.post("/api/logout", (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie("tb.sid");
    res.json({ ok: true });
  });
});

// ---------- Էջեր ----------
const pub = path.join(__dirname, "public");
app.get("/register", (req, res) => res.sendFile(path.join(pub, "register.html")));
app.get("/login", (req, res) => res.sendFile(path.join(pub, "login.html")));
// Պրոֆիլի էջը բացվում է միայն մուտք գործած օգտատիրոջ համար
app.get("/profile", (req, res) => {
  if (!req.session.userId || !q.byId.get(req.session.userId)) return res.redirect("/login");
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(pub, "profile.html"));
});
// Ուղիղ /profile.html հղումը նույնպես անցնում է նույն ստուգումով (express.static-ից առաջ)
app.get("/profile.html", (req, res) => res.redirect("/profile"));
app.use(express.static(pub));

// Սխալների մշակում. գրում ենք միայն սխալի հաղորդագրությունը (երբեք՝ հարցման մարմինը)
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") return res.status(400).json({ errors: {} });
  console.error("Սերվերի սխալ:", err && err.message);
  res.status(500).json({ errors: { form: "Սերվերի սխալ։ Փորձեք կրկին" } });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`TableBook-ը աշխատում է՝ http://localhost:${port}`));
