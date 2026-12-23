"use strict";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s()-]+$/;
const TZ = "Asia/Yerevan";
const MAX_DAYS = 60;
const SLOT = 30;

const str = v => (typeof v === "string" ? v : "");
const isPhone = s => {
  const digits = s.replace(/\D/g, "").length;
  return PHONE_RE.test(s) && digits >= 8 && digits <= 15;
};

// Երևանի ընթացիկ օրը և րոպեն՝ անկախ սերվերի ժամային գոտուց
function yerevanNow(date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
    }).formatToParts(date).map(x => [x.type, x.value])
  );
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// "19:30" → 1170, սխալի դեպքում՝ null. "24:00"-ն թույլատրելի է որպես փակման ժամ
function toMin(s) {
  const m = /^(\d{2}):(\d{2})$/.exec(str(s));
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  return Number(m[2]) < 60 && v <= 1440 ? v : null;
}
const toTime = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// Պարզ սահմանափակում ըստ IP-ի (մեկ պրոցեսի հիշողության մեջ)
function rateLimit(max, windowMs) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    let h = hits.get(req.ip);
    if (!h || h.reset <= now) hits.set(req.ip, (h = { n: 0, reset: now + windowMs }));
    if (++h.n > max) {
      res.set("Retry-After", String(Math.ceil((h.reset - now) / 1000)));
      return res.status(429).json({ errors: { form: "tooMany" } });
    }
    next();
  };
}

module.exports = { EMAIL_RE, MAX_DAYS, SLOT, str, isPhone, yerevanNow, addDays, isDate, toMin, toTime, rateLimit };
