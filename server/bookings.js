"use strict";

const crypto = require("crypto");
const { str, isPhone, yerevanNow, addDays, isDate, toMin, toTime, MAX_DAYS, SLOT } = require("./util");

function createBookings(db, now) {
  const q = {
    busy: db.prepare("SELECT table_id, start_min, end_min FROM bookings WHERE restaurant_id = ? AND date = ? AND status IN ('pending','confirmed')"),
    restaurant: db.prepare("SELECT * FROM restaurants WHERE id = ?"),
    tables: db.prepare("SELECT * FROM tables WHERE restaurant_id = ? AND active = 1 ORDER BY seats, id"),
    insert: db.prepare(`
      INSERT INTO bookings (token, restaurant_id, table_id, user_id, guest_name, guest_phone, note, guests, date, start_min, end_min, status, created_by)
      VALUES (@token, @restaurantId, @tableId, @userId, @name, @phone, @note, @guests, @date, @start, @end, @status, @createdBy)`)
  };
  const SELECT = `
    SELECT b.*, r.name_hy, r.name_ru, r.name_en, r.address, r.phone AS restaurant_phone, r.active AS restaurant_active,
      t.label AS table_label, v.rating, v.text AS review_text
    FROM bookings b
    JOIN restaurants r ON r.id = b.restaurant_id
    JOIN tables t ON t.id = b.table_id
    LEFT JOIN reviews v ON v.booking_id = b.id`;

  const overlaps = (b, start, end) => b.start_min < end && start < b.end_min;

  // Օրվա բոլոր ժամերը և ամեն ժամի ազատ սեղանների id-ները
  function availability(r, date) {
    const t = yerevanNow(now());
    const tables = q.tables.all(r.id);
    const busy = q.busy.all(r.id, date);
    const slots = [];
    for (let s = r.opens; s + r.duration <= r.closes; s += SLOT) {
      const past = date < t.date || (date === t.date && s <= t.min);
      const free = past ? [] : tables
        .filter(x => !busy.some(b => b.table_id === x.id && overlaps(b, s, s + r.duration)))
        .map(x => x.id);
      slots.push({ time: toTime(s), past, free });
    }
    return slots;
  }

  const inRange = date => {
    const today = yerevanNow(now()).date;
    return isDate(date) && date >= today && date <= addDays(today, MAX_DAYS);
  };

  // Ստուգումն ու գրանցումը մեկ transaction-ում են, որ նույն սեղանը երկու անգամ չամրագրվի
  const create = db.transaction((restaurantId, body, { userId = null, admin = false } = {}) => {
    const errors = {};
    const r = q.restaurant.get(restaurantId);
    if (!r || (!r.active && !admin)) return { status: 404, errors: { form: "notFound" } };

    const name = str(body.name).trim();
    const phone = str(body.phone).trim();
    const note = str(body.note).trim();
    const date = str(body.date);
    const start = toMin(body.time);
    const guests = Number(body.guests);
    if (name.length < 2 || name.length > 80) errors.name = "name";
    if (!isPhone(phone)) errors.phone = "phone";
    if (note.length > 300) errors.note = "tooLong";
    if (!inRange(date)) errors.date = "date";
    if (!Number.isInteger(guests) || guests < 1 || guests > 20) errors.guests = "guests";
    const t = yerevanNow(now());
    if (start === null || start < r.opens || start + r.duration > r.closes || (start - r.opens) % SLOT ||
        (date === t.date && start <= t.min)) errors.time = "time";
    if (Object.keys(errors).length) return { status: 400, errors };

    const end = start + r.duration;
    const busy = q.busy.all(r.id, date).filter(b => overlaps(b, start, end));
    const fits = q.tables.all(r.id).filter(x => x.seats >= guests);
    const free = fits.filter(x => !busy.some(b => b.table_id === x.id));
    let table;
    if (body.tableId == null || body.tableId === "") {
      table = free[0]; // ամենափոքր հարմար սեղանը
      if (!table) return { status: 409, errors: { table: fits.length ? "noTables" : "tooManyGuests" } };
    } else {
      const id = Number(body.tableId);
      if (!fits.some(x => x.id === id)) return { status: 400, errors: { table: "table" } };
      table = free.find(x => x.id === id);
      if (!table) return { status: 409, errors: { table: "tableTaken" } };
    }

    const token = crypto.randomBytes(18).toString("base64url");
    const info = q.insert.run({
      token, restaurantId: r.id, tableId: table.id, userId, name, phone, note, guests, date, start, end,
      status: admin ? "confirmed" : "pending", createdBy: admin ? "admin" : "guest"
    });
    return { status: 201, token, id: Number(info.lastInsertRowid) };
  });

  function toJson(b) {
    const t = yerevanNow(now());
    const at = b.date + toTime(b.start_min), end = b.date + toTime(b.end_min), cur = t.date + toTime(t.min);
    const live = b.status === "pending" || b.status === "confirmed";
    return {
      restaurant: {
        id: b.restaurant_id, name: { hy: b.name_hy, ru: b.name_ru, en: b.name_en },
        address: b.address, phone: b.restaurant_phone, active: Boolean(b.restaurant_active)
      },
      table: b.table_label, name: b.guest_name, guests: b.guests, note: b.note,
      date: b.date, time: toTime(b.start_min), endTime: toTime(b.end_min), status: b.status,
      canCancel: live && at > cur,
      canReview: b.status === "confirmed" && end <= cur && b.rating == null,
      review: b.rating == null ? null : { rating: b.rating, text: b.review_text }
    };
  }

  return { SELECT, availability, inRange, create: (...a) => create.immediate(...a), toJson };
}

module.exports = createBookings;
