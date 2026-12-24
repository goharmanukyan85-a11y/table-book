"use strict";

const { str, isPhone, toMin, toTime, SLOT } = require("./util");

const CUISINES = ["armenian", "georgian", "italian", "asian", "european", "seafood", "grill", "cafe", "vegetarian", "other"];
const DISTRICTS = ["kentron", "arabkir", "ajapnyak", "avan", "davtashen", "erebuni", "kanaker", "malatia", "nor-nork", "nork-marash", "nubarashen", "shengavit", "other"];
const ART_COUNT = 6;

function validateRestaurant(b) {
  const errors = {};
  const v = {};
  const text = (key, max, required) => {
    v[key] = str(b[key]).trim();
    if ((required && !v[key]) || v[key].length > max) errors[key] = v[key] ? "tooLong" : "required";
  };
  text("name_hy", 80, true); text("name_ru", 80); text("name_en", 80);
  text("desc_hy", 1500, true); text("desc_ru", 1500); text("desc_en", 1500);
  text("address", 160, true);
  text("phone", 30);
  if (v.phone && !isPhone(v.phone)) errors.phone = "phone";
  v.cuisine = str(b.cuisine);
  if (!CUISINES.includes(v.cuisine)) errors.cuisine = "required";
  v.district = str(b.district);
  if (!DISTRICTS.includes(v.district)) errors.district = "required";
  v.price = Number(b.price);
  if (![1, 2, 3].includes(v.price)) errors.price = "required";
  v.duration = Number(b.duration);
  if (!Number.isInteger(v.duration) || v.duration < 30 || v.duration > 360 || v.duration % SLOT) errors.duration = "duration";
  v.opens = toMin(b.opens);
  v.closes = toMin(b.closes);
  if (v.opens === null || v.opens % SLOT) errors.opens = "hours";
  if (v.closes === null || v.closes % SLOT) errors.closes = "hours";
  if (!errors.opens && !errors.closes && !errors.duration && v.opens + v.duration > v.closes) errors.closes = "hoursOrder";
  v.active = b.active === false ? 0 : 1;
  return { values: v, errors };
}

function validateTables(list) {
  if (!Array.isArray(list) || list.length > 60) return null;
  const out = [];
  for (const t of list) {
    if (!t || typeof t !== "object") return null;
    const label = str(t.label).trim();
    const seats = Number(t.seats), x = Number(t.x), y = Number(t.y);
    if (!label || label.length > 12) return null;
    if (!Number.isInteger(seats) || seats < 1 || seats > 20) return null;
    if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) return null;
    if (!["round", "square"].includes(t.shape)) return null;
    const id = t.id == null ? null : Number(t.id);
    if (id !== null && !Number.isInteger(id)) return null;
    out.push({ id, label, seats, shape: t.shape, x, y });
  }
  if (new Set(out.map(t => t.label.toLowerCase())).size !== out.length) return null;
  return out;
}

function createRestaurants(db) {
  const SELECT = `
    SELECT r.*,
      (SELECT ROUND(AVG(rating), 1) FROM reviews v WHERE v.restaurant_id = r.id AND v.hidden = 0) AS rating,
      (SELECT COUNT(*) FROM reviews v WHERE v.restaurant_id = r.id AND v.hidden = 0) AS review_count,
      (SELECT COALESCE(MAX(seats), 0) FROM tables t WHERE t.restaurant_id = r.id AND t.active = 1) AS max_seats
    FROM restaurants r`;
  const q = {
    active: db.prepare(`${SELECT} WHERE r.active = 1 ORDER BY r.id DESC`),
    all: db.prepare(`${SELECT} ORDER BY r.id DESC`),
    byId: db.prepare(`${SELECT} WHERE r.id = ?`),
    tables: db.prepare("SELECT id, label, seats, shape, x, y FROM tables WHERE restaurant_id = ? AND active = 1 ORDER BY id")
  };

  const toJson = r => ({
    id: r.id,
    name: { hy: r.name_hy, ru: r.name_ru, en: r.name_en },
    desc: { hy: r.desc_hy, ru: r.desc_ru, en: r.desc_en },
    cuisine: r.cuisine, district: r.district, address: r.address, phone: r.phone,
    price: r.price, opens: toTime(r.opens), closes: toTime(r.closes), duration: r.duration,
    image: r.image ? `/uploads/${r.image}` : `/img/cover-${r.art}.svg`,
    hasPhoto: Boolean(r.image),
    active: Boolean(r.active), demo: Boolean(r.is_demo),
    rating: r.rating, reviewCount: r.review_count, maxSeats: r.max_seats
  });

  return { q, toJson };
}

module.exports = { createRestaurants, validateRestaurant, validateTables, ART_COUNT };
