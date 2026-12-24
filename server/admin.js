"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const { validateRestaurant, validateTables, ART_COUNT } = require("./restaurants");
const { str, isDate, yerevanNow } = require("./util");

const COLS = ["name_hy", "name_ru", "name_en", "desc_hy", "desc_ru", "desc_en", "cuisine", "district", "address", "phone", "price", "opens", "closes", "duration", "active"];

// Ֆայլի իրական տեսակը որոշվում է առաջին բայթերով, ոչ թե անունով կամ Content-Type-ով
function imageExt(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

module.exports = function createAdmin({ db, auth, restaurants, bookings, now, uploadsDir }) {
  const router = express.Router();
  router.use(auth.requireAdmin);

  const q = {
    insert: db.prepare(`INSERT INTO restaurants (${COLS.join(", ")}) VALUES (${COLS.map(c => "@" + c).join(", ")})`),
    setArt: db.prepare("UPDATE restaurants SET art = ? WHERE id = ?"),
    update: db.prepare(`UPDATE restaurants SET ${COLS.map(c => `${c} = @${c}`).join(", ")} WHERE id = @id`),
    setImage: db.prepare("UPDATE restaurants SET image = ? WHERE id = ?"),
    del: db.prepare("DELETE FROM restaurants WHERE id = ?"),
    hasBookings: db.prepare("SELECT 1 FROM bookings WHERE restaurant_id = ? LIMIT 1"),
    tableUsed: db.prepare("SELECT 1 FROM bookings WHERE table_id = ? LIMIT 1"),
    tableUpcoming: db.prepare(`SELECT 1 FROM bookings WHERE table_id = @id AND status IN ('pending','confirmed')
      AND (date > @date OR (date = @date AND end_min > @min)) LIMIT 1`),
    tableInsert: db.prepare("INSERT INTO tables (restaurant_id, label, seats, shape, x, y) VALUES (@rid, @label, @seats, @shape, @x, @y)"),
    tableUpdate: db.prepare("UPDATE tables SET label = @label, seats = @seats, shape = @shape, x = @x, y = @y WHERE id = @id"),
    tableOff: db.prepare("UPDATE tables SET active = 0 WHERE id = ?"),
    tableDel: db.prepare("DELETE FROM tables WHERE id = ?"),
    booking: db.prepare(`${bookings.SELECT} WHERE b.id = ?`),
    setStatus: db.prepare("UPDATE bookings SET status = ? WHERE id = ? AND status = ?"),
    pending: db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending' AND date >= ?"),
    today: db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(guests), 0) AS guests FROM bookings WHERE status = 'confirmed' AND date = ?"),
    reviews: db.prepare(`SELECT v.id, v.author, v.rating, v.text, v.hidden, v.created_at, r.name_hy, r.name_ru, r.name_en
      FROM reviews v JOIN restaurants r ON r.id = v.restaurant_id ORDER BY v.id DESC LIMIT 200`),
    hideReview: db.prepare("UPDATE reviews SET hidden = ? WHERE id = ?"),
    messages: db.prepare("SELECT id, name, email, text, created_at FROM messages ORDER BY id DESC LIMIT 200")
  };
  const notFound = res => res.status(404).json({ errors: { form: "notFound" } });
  const adminBooking = b => ({ id: b.id, token: b.token, phone: b.guest_phone, createdBy: b.created_by, ...bookings.toJson(b) });
  const full = id => {
    const r = restaurants.q.byId.get(id);
    return { restaurant: restaurants.toJson(r), tables: restaurants.q.tables.all(id) };
  };
  const removeFile = name => { if (name) fs.rm(path.join(uploadsDir, name), { force: true }, () => {}); };

  router.param("id", (req, res, next, id) => {
    req.id = /^\d+$/.test(id) ? Number(id) : 0;
    next();
  });

  router.get("/summary", (req, res) => {
    const { date } = yerevanNow(now());
    const t = q.today.get(date);
    res.json({ pending: q.pending.get(date).n, today: t.n, todayGuests: t.guests, date });
  });

  // ---------- Ռեստորաններ ----------
  router.get("/restaurants", (req, res) => {
    res.json({ restaurants: restaurants.q.all.all().map(restaurants.toJson) });
  });
  router.get("/restaurants/:id", (req, res) => {
    if (!restaurants.q.byId.get(req.id)) return notFound(res);
    res.json(full(req.id));
  });
  router.post("/restaurants", (req, res) => {
    const { values, errors } = validateRestaurant(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    const id = Number(q.insert.run(values).lastInsertRowid);
    q.setArt.run((id % ART_COUNT) + 1, id);
    res.status(201).json(full(id));
  });
  router.put("/restaurants/:id", (req, res) => {
    if (!restaurants.q.byId.get(req.id)) return notFound(res);
    const { values, errors } = validateRestaurant(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    q.update.run({ ...values, id: req.id });
    res.json(full(req.id));
  });
  router.delete("/restaurants/:id", (req, res) => {
    const r = restaurants.q.byId.get(req.id);
    if (!r) return notFound(res);
    if (q.hasBookings.get(req.id)) return res.status(409).json({ errors: { form: "hasBookings" } });
    q.del.run(req.id);
    removeFile(r.image);
    res.json({ ok: true });
  });

  router.put("/restaurants/:id/image", express.raw({ type: () => true, limit: "5mb" }), (req, res) => {
    const r = restaurants.q.byId.get(req.id);
    if (!r) return notFound(res);
    const ext = imageExt(req.body);
    if (!ext) return res.status(400).json({ errors: { image: "image" } });
    const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, name), req.body);
    q.setImage.run(name, r.id);
    removeFile(r.image);
    res.json(full(r.id));
  });
  router.delete("/restaurants/:id/image", (req, res) => {
    const r = restaurants.q.byId.get(req.id);
    if (!r) return notFound(res);
    q.setImage.run("", r.id);
    removeFile(r.image);
    res.json(full(r.id));
  });

  // ---------- Սրահի սեղաններ (ամբողջ սխեման մեկ անգամից) ----------
  const saveTables = db.transaction((rid, list) => {
    const t = yerevanNow(now());
    const old = new Map(restaurants.q.tables.all(rid).map(x => [x.id, x]));
    for (const x of list) if (x.id !== null && !old.has(x.id)) return "tables";
    const keep = new Set(list.map(x => x.id));
    for (const id of old.keys()) {
      if (keep.has(id)) continue;
      // Առաջիկա ամրագրում ունեցող սեղանը չի կարելի հանել
      if (q.tableUpcoming.get({ id, date: t.date, min: t.min })) return "tableHasBookings";
      if (q.tableUsed.get(id)) q.tableOff.run(id); else q.tableDel.run(id);
    }
    for (const x of list) {
      if (x.id === null) q.tableInsert.run({ rid, label: x.label, seats: x.seats, shape: x.shape, x: x.x, y: x.y });
      else q.tableUpdate.run(x);
    }
    return null;
  });
  router.put("/restaurants/:id/tables", (req, res) => {
    if (!restaurants.q.byId.get(req.id)) return notFound(res);
    const list = validateTables((req.body || {}).tables);
    if (!list) return res.status(400).json({ errors: { form: "tables" } });
    // Սխալի դեպքում transaction-ը հետ է գլորվում
    let error = null;
    try {
      db.transaction(() => { error = saveTables(req.id, list); if (error) throw new Error("rollback"); })();
    } catch (e) { if (!error) throw e; }
    if (error) return res.status(error === "tables" ? 400 : 409).json({ errors: { form: error } });
    res.json(full(req.id));
  });

  router.get("/restaurants/:id/availability", (req, res) => {
    const r = restaurants.q.byId.get(req.id);
    if (!r) return notFound(res);
    const date = str(req.query.date);
    if (!bookings.inRange(date)) return res.status(400).json({ errors: { date: "date" } });
    res.json({ slots: bookings.availability(r, date) });
  });

  // ---------- Ամրագրումներ ----------
  router.get("/bookings", (req, res) => {
    const where = [], args = [];
    const rid = Number(req.query.restaurant);
    if (rid) { where.push("b.restaurant_id = ?"); args.push(rid); }
    if (["pending", "confirmed", "declined", "cancelled"].includes(req.query.status)) { where.push("b.status = ?"); args.push(req.query.status); }
    const date = str(req.query.date);
    if (isDate(date)) { where.push("b.date = ?"); args.push(date); }
    else { where.push("b.date >= ?"); args.push(yerevanNow(now()).date); } // առանց օրվա՝ միայն առաջիկաները
    const rows = db.prepare(`${bookings.SELECT} WHERE ${where.join(" AND ")} ORDER BY b.date, b.start_min, b.id LIMIT 500`).all(...args);
    res.json({ bookings: rows.map(adminBooking) });
  });
  router.post("/bookings", (req, res) => {
    const body = req.body || {};
    const out = bookings.create(Number(body.restaurantId) || 0, body, { admin: true });
    if (out.errors) return res.status(out.status).json({ errors: out.errors });
    res.status(201).json({ booking: adminBooking(q.booking.get(out.id)) });
  });
  const FROM = { confirmed: ["pending"], declined: ["pending"], cancelled: ["pending", "confirmed"] };
  router.post("/bookings/:id/status", (req, res) => {
    const b = q.booking.get(req.id);
    if (!b) return notFound(res);
    const status = str((req.body || {}).status);
    if (!Object.hasOwn(FROM, status) || !FROM[status].includes(b.status)) return res.status(409).json({ errors: { form: "statusChange" } });
    q.setStatus.run(status, b.id, b.status);
    res.json({ booking: adminBooking(q.booking.get(b.id)) });
  });

  // ---------- Կարծիքներ և հաղորդագրություններ ----------
  router.get("/reviews", (req, res) => {
    res.json({
      reviews: q.reviews.all().map(v => ({
        id: v.id, author: v.author, rating: v.rating, text: v.text, hidden: Boolean(v.hidden), date: v.created_at.slice(0, 10),
        restaurant: { hy: v.name_hy, ru: v.name_ru, en: v.name_en }
      }))
    });
  });
  router.post("/reviews/:id/hidden", (req, res) => {
    const info = q.hideReview.run((req.body || {}).hidden ? 1 : 0, req.id);
    if (!info.changes) return notFound(res);
    res.json({ ok: true });
  });
  router.get("/messages", (req, res) => {
    res.json({ messages: q.messages.all().map(m => ({ id: m.id, name: m.name, email: m.email, text: m.text, date: m.created_at.slice(0, 10) })) });
  });

  return router;
};
