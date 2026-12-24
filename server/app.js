"use strict";

const path = require("path");
const express = require("express");
const session = require("express-session");
const SqliteStore = require("./session-store");
const { openDb } = require("./db");
const createAuth = require("./auth");
const { createRestaurants } = require("./restaurants");
const createBookings = require("./bookings");
const createPublicApi = require("./public-api");
const createAdmin = require("./admin");

const DEFAULT_LIMITS = { register: 10, login: 20, booking: 20, message: 10 };

function createApp({ dataDir, secret, production = false, now = () => new Date(), limits = {} }) {
  const db = openDb(dataDir);
  const uploadsDir = path.join(dataDir, "uploads");
  const ctx = { db, now, uploadsDir, limits: { ...DEFAULT_LIMITS, ...limits } };
  ctx.auth = createAuth(db, ctx.limits);
  ctx.restaurants = createRestaurants(db);
  ctx.bookings = createBookings(db, now);

  const app = express();
  app.disable("x-powered-by");
  if (production) app.set("trust proxy", 1); // հոսթինգի մեկ reverse proxy

  app.use((req, res, next) => {
    res.set({
      "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin"
    });
    if (production) res.set("Strict-Transport-Security", "max-age=15552000");
    next();
  });
  app.get("/healthz", (req, res) => { db.prepare("SELECT 1").get(); res.json({ ok: true }); });

  // Ստատիկ ֆայլերը սեսիա չեն պահանջում
  const pub = path.join(__dirname, "..", "public");
  app.get(/\.html$/, (req, res) => res.redirect(req.path === "/index.html" ? "/" : req.path.slice(0, -5)));
  app.use("/uploads", express.static(uploadsDir, { index: false, maxAge: "30d", immutable: true }));
  app.use(express.static(pub, { index: false }));

  app.use(express.json({ limit: "64kb" }));
  app.use(session({
    name: "tb.sid", secret, store: new SqliteStore(db),
    resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: production, maxAge: 7 * 24 * 60 * 60 * 1000 }
  }));

  app.use("/api", (req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  app.use("/api", ctx.auth.router);
  app.use("/api/admin", createAdmin(ctx));
  app.use("/api", createPublicApi(ctx));
  app.use("/api", (req, res) => res.status(404).json({ errors: { form: "notFound" } }));

  // ---------- Էջեր ----------
  const page = name => (req, res) => res.sendFile(path.join(pub, `${name}.html`));
  app.get("/", page("index"));
  app.get("/about", page("about"));
  app.get("/login", page("login"));
  app.get("/register", page("register"));
  app.get("/restaurant/:id", page("restaurant"));
  app.get("/booking/:token", (req, res, next) => { res.set({ "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" }); next(); }, page("booking"));
  app.get("/profile", (req, res) => (ctx.auth.currentUser(req) ? page("profile")(req, res) : res.redirect("/login?next=/profile")));
  app.get("/admin", (req, res) => {
    const user = ctx.auth.currentUser(req);
    if (!user) return res.redirect("/login?next=/admin");
    if (user.role !== "admin") return res.redirect("/");
    page("admin")(req, res);
  });
  app.use((req, res) => { res.status(404); page("404")(req, res); });

  // Գրում ենք միայն սխալի հաղորդագրությունը (երբեք՝ հարցման մարմինը)
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === "entity.too.large") return res.status(413).json({ errors: { form: "tooLarge" } });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ errors: { form: "badRequest" } });
    console.error("Սերվերի սխալ:", err.message);
    res.status(500).json({ errors: { form: "server" } });
  });

  return { app, db };
}

module.exports = createApp;
