"use strict";

const express = require("express");
const { EMAIL_RE, str, isDate, toMin, toTime, yerevanNow, rateLimit } = require("./util");

module.exports = function createPublicApi({ db, auth, restaurants, bookings, now, limits }) {
  const router = express.Router();
  const q = {
    reviews: db.prepare("SELECT author, rating, text, created_at FROM reviews WHERE restaurant_id = ? AND hidden = 0 ORDER BY id DESC LIMIT 100"),
    latest: db.prepare(`SELECT v.author, v.rating, v.text, v.created_at, r.id, r.name_hy, r.name_ru, r.name_en
      FROM reviews v JOIN restaurants r ON r.id = v.restaurant_id WHERE v.hidden = 0 AND r.active = 1 ORDER BY v.id DESC LIMIT 6`),
    byToken: db.prepare(`${bookings.SELECT} WHERE b.token = ?`),
    mine: db.prepare(`${bookings.SELECT} WHERE b.user_id = ? ORDER BY b.date DESC, b.start_min DESC LIMIT 100`),
    cancel: db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status IN ('pending','confirmed')"),
    review: db.prepare("INSERT INTO reviews (booking_id, restaurant_id, author, rating, text) VALUES (?, ?, ?, ?, ?)"),
    message: db.prepare("INSERT INTO messages (name, email, text) VALUES (?, ?, ?)")
  };
  const notFound = res => res.status(404).json({ errors: { form: "notFound" } });

  // Ցանկ. date + time + guests-ի դեպքում ամեն ռեստորան ստանում է available դաշտը
  router.get("/restaurants", (req, res) => {
    const date = str(req.query.date), start = toMin(req.query.time);
    const guests = Number(req.query.guests) || 1;
    const check = isDate(date) && start !== null;
    const list = restaurants.q.active.all().map(r => {
      const json = restaurants.toJson(r);
      if (check) {
        const slot = bookings.inRange(date) && bookings.availability(r, date).find(s => s.time === toTime(start));
        const seats = new Map(restaurants.q.tables.all(r.id).map(t => [t.id, t.seats]));
        json.available = Boolean(slot && slot.free.some(id => seats.get(id) >= guests));
      }
      return json;
    });
    res.json({ restaurants: list, today: yerevanNow(now()).date });
  });

  // Վերջին կարծիքները՝ գլխավոր էջի համար
  router.get("/reviews", (req, res) => {
    res.json({
      reviews: q.latest.all().map(v => ({
        author: v.author, rating: v.rating, text: v.text, date: v.created_at.slice(0, 10),
        restaurant: { id: v.id, name: { hy: v.name_hy, ru: v.name_ru, en: v.name_en } }
      }))
    });
  });

  const load = req => {
    const r = restaurants.q.byId.get(Number(req.params.id) || 0);
    return r && r.active ? r : null;
  };

  router.get("/restaurants/:id", (req, res) => {
    const r = load(req);
    if (!r) return notFound(res);
    res.json({
      restaurant: restaurants.toJson(r),
      tables: restaurants.q.tables.all(r.id),
      reviews: q.reviews.all(r.id).map(v => ({ author: v.author, rating: v.rating, text: v.text, date: v.created_at.slice(0, 10) })),
      today: yerevanNow(now()).date
    });
  });

  router.get("/restaurants/:id/availability", (req, res) => {
    const r = load(req);
    if (!r) return notFound(res);
    const date = str(req.query.date);
    if (!bookings.inRange(date)) return res.status(400).json({ errors: { date: "date" } });
    res.json({ slots: bookings.availability(r, date) });
  });

  router.post("/restaurants/:id/bookings", rateLimit(limits.booking, 60 * 60e3), (req, res) => {
    const user = auth.currentUser(req);
    const out = bookings.create(Number(req.params.id) || 0, req.body || {}, { userId: user && user.id });
    if (out.errors) return res.status(out.status).json({ errors: out.errors });
    res.status(201).json({ token: out.token });
  });

  router.get("/bookings/:token", (req, res) => {
    const b = q.byToken.get(req.params.token);
    if (!b) return notFound(res);
    res.json({ booking: bookings.toJson(b) });
  });

  router.post("/bookings/:token/cancel", (req, res) => {
    const b = q.byToken.get(req.params.token);
    if (!b) return notFound(res);
    if (!bookings.toJson(b).canCancel) return res.status(409).json({ errors: { form: "cannotCancel" } });
    q.cancel.run(b.id);
    res.json({ booking: bookings.toJson(q.byToken.get(req.params.token)) });
  });

  // Կարծիք կարող է թողնել միայն ամրագրում արած հյուրը՝ մեկ ամրագրումից մեկ կարծիք
  router.post("/bookings/:token/review", (req, res) => {
    const b = q.byToken.get(req.params.token);
    if (!b) return notFound(res);
    if (!bookings.toJson(b).canReview) return res.status(409).json({ errors: { form: "cannotReview" } });
    const body = req.body || {};
    const rating = Number(body.rating), text = str(body.text).trim();
    const errors = {};
    if (![1, 2, 3, 4, 5].includes(rating)) errors.rating = "rating";
    if (text.length < 5 || text.length > 500) errors.text = "review";
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    // Հրապարակվում է միայն անունը, առանց ազգանվան
    q.review.run(b.id, b.restaurant_id, b.guest_name.split(/\s+/)[0], rating, text);
    res.status(201).json({ booking: bookings.toJson(q.byToken.get(req.params.token)) });
  });

  router.get("/my/bookings", (req, res) => {
    const user = auth.currentUser(req);
    if (!user) return res.status(401).json({ errors: { form: "loginRequired" } });
    res.json({ bookings: q.mine.all(user.id).map(b => ({ token: b.token, ...bookings.toJson(b) })) });
  });

  router.post("/messages", rateLimit(limits.message, 60 * 60e3), (req, res) => {
    const body = req.body || {};
    const name = str(body.name).trim(), email = str(body.email).trim(), text = str(body.text).trim();
    const errors = {};
    if (name.length < 2 || name.length > 80) errors.name = "name";
    if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "email";
    if (text.length < 10 || text.length > 1000) errors.text = "message";
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    q.message.run(name, email, text);
    res.status(201).json({ ok: true });
  });

  return router;
};
