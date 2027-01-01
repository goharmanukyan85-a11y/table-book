"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const { EMAIL_RE, str, isPhone, rateLimit } = require("./util");

// Գրանցման հեռախոսահամարում թույլատրվում են միայն թվանշան, +, բացատ և գծիկ
const PHONE_CHARS = /^[0-9+ -]+$/;

// Սխալները վերադարձվում են կոդերով, տեքստը թարգմանում է էջը (public/js/i18n.js, «err.*»)
function validateRegistration(body) {
  const firstName = str(body.firstName).trim();
  const lastName = str(body.lastName).trim();
  const email = str(body.email).trim().toLowerCase();
  const telephone = str(body.telephone).trim();
  const password = str(body.password);
  const errors = {};

  if (!firstName || firstName.length > 60) errors.firstName = "firstName";
  if (!lastName || lastName.length > 60) errors.lastName = "lastName";
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "accountEmail";
  if (!PHONE_CHARS.test(telephone) || !isPhone(telephone)) errors.telephone = "accountPhone";
  if (password.length < 8) errors.password = "password";
  else if (Buffer.byteLength(password, "utf8") > 72) errors.password = "passwordMax"; // bcrypt-ի սահմանափակում

  return { values: { firstName, lastName, email, telephone, password }, errors };
}

// Անհայտ էլ. փոստի դեպքում էլ կատարում ենք հեշի համեմատում՝ պատասխանի ժամանակը չտարբերվելու համար
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

function createAuth(db, limits) {
  const q = {
    byEmail: db.prepare("SELECT id, password_hash FROM users WHERE email = ?"),
    byId: db.prepare("SELECT id, first_name, last_name, email, telephone, role FROM users WHERE id = ?"),
    insert: db.prepare("INSERT INTO users (first_name, last_name, email, telephone, password_hash) VALUES (?, ?, ?, ?, ?)")
  };

  // Դերը կարդացվում է բազայից ամեն հարցման ժամանակ, ոչ թե սեսիայից
  const currentUser = req => (req.session.userId ? q.byId.get(req.session.userId) || null : null);

  function requireAdmin(req, res, next) {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ errors: { form: "loginRequired" } });
    if (user.role !== "admin") return res.status(403).json({ errors: { form: "forbidden" } });
    req.user = user;
    next();
  }

  // Նոր սեսիա՝ մուտքից հետո (session fixation-ից պաշտպանվելու համար)
  function logIn(req, userId, done) {
    req.session.regenerate(err => {
      if (err) return done(err);
      req.session.userId = userId;
      req.session.save(done);
    });
  }

  const router = express.Router();

  router.post("/register", rateLimit(limits.register, 60 * 60e3), async (req, res, next) => {
    const { values, errors } = validateRegistration(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    if (q.byEmail.get(values.email)) return res.status(409).json({ errors: { email: "emailTaken" } });

    const hash = await bcrypt.hash(values.password, 10);
    let info;
    try {
      info = q.insert.run(values.firstName, values.lastName, values.email, values.telephone, hash);
    } catch (e) {
      // Եզակիության խախտում (օրինակ՝ միաժամանակյա երկու հարցում)
      if (String(e.code).startsWith("SQLITE_CONSTRAINT")) return res.status(409).json({ errors: { email: "emailTaken" } });
      throw e;
    }
    logIn(req, Number(info.lastInsertRowid), err => (err ? next(err) : res.status(201).json({ ok: true })));
  });

  router.post("/login", rateLimit(limits.login, 15 * 60e3), async (req, res, next) => {
    const body = req.body || {};
    const user = q.byEmail.get(str(body.email).trim().toLowerCase());
    const ok = await bcrypt.compare(str(body.password), user ? user.password_hash : DUMMY_HASH);
    // Նույն սխալը՝ անկախ նրանից՝ էլ. փոստն է սխալ, թե գաղտնաբառը
    if (!user || !ok) return res.status(401).json({ errors: { password: "badLogin" } });
    logIn(req, user.id, err => (err ? next(err) : res.json({ ok: true })));
  });

  router.get("/me", (req, res) => {
    const u = currentUser(req);
    if (!u) return res.json({ authenticated: false });
    res.json({
      authenticated: true,
      user: { firstName: u.first_name, lastName: u.last_name, email: u.email, telephone: u.telephone, role: u.role }
    });
  });

  router.post("/logout", (req, res, next) => {
    req.session.destroy(err => {
      if (err) return next(err);
      res.clearCookie("tb.sid");
      res.json({ ok: true });
    });
  });

  return { router, currentUser, requireAdmin };
}

module.exports = createAuth;
