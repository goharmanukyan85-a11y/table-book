"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Database = require("better-sqlite3");
const createApp = require("../server/app");
const { yerevanNow } = require("../server/util");

// Ֆիքսված ժամ՝ 2026-12-22 18:10 Երևանում (UTC+4)
let clock = new Date("2026-12-22T14:10:00Z");
let base, server, db, dir, admin, user;

const FORM = {
  name_hy: "Թեստ", desc_hy: "Նկարագրություն", address: "Հասցե 1", cuisine: "armenian", district: "kentron",
  price: 2, opens: "12:00", closes: "22:00", duration: 120
};

async function call(method, url, body, cookie, raw) {
  const res = await fetch(base + url, {
    method, redirect: "manual",
    headers: { ...(raw ? { "Content-Type": "image/png" } : body !== undefined ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: raw ? body : body === undefined ? undefined : JSON.stringify(body)
  });
  const json = await res.json().catch(() => null);
  const set = res.headers.get("set-cookie");
  return { status: res.status, json, headers: res.headers, cookie: set && set.split(";")[0] };
}
const register = email => call("POST", "/api/register", { firstName: "Անի", lastName: "Թեստ", email, telephone: "+374 91 000 000", password: "test-pass-1" });
const book = (id, extra, cookie) => call("POST", `/api/restaurants/${id}/bookings`,
  { name: "Արամ Պետրոսյան", phone: "091000000", date: "2026-12-23", time: "19:00", guests: 2, ...extra }, cookie);

async function newRestaurant(tables = [{ label: "1", seats: 4, shape: "round", x: 20, y: 20 }], form = {}) {
  const r = await call("POST", "/api/admin/restaurants", { ...FORM, ...form }, admin);
  assert.equal(r.status, 201);
  const id = r.json.restaurant.id;
  const t = await call("PUT", `/api/admin/restaurants/${id}/tables`, { tables }, admin);
  assert.equal(t.status, 200);
  return { id, tables: t.json.tables };
}

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "tablebook-"));
  const made = createApp({ dataDir: dir, secret: "test", now: () => clock, limits: { register: 100, login: 100, booking: 1000, message: 2 } });
  db = made.db;
  await new Promise(ok => { server = made.app.listen(0, ok); });
  base = `http://127.0.0.1:${server.address().port}`;
  admin = (await register("admin@example.com")).cookie;
  db.prepare("UPDATE users SET role = 'admin' WHERE email = 'admin@example.com'").run();
  user = (await register("user@example.com")).cookie;
});
after(() => { server.closeAllConnections(); server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test("հին բազան միգրացվում է, հաշիվները մնում են, պատճենը ստեղծվում է", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "tablebook-old-"));
  const old = new Database(path.join(d, "tablebook.db"));
  old.exec(fs.readFileSync(path.join(__dirname, "../db/schema.sql"), "utf8"));
  old.prepare("INSERT INTO users (first_name,last_name,email,telephone,password_hash) VALUES ('Ա','Բ','old@example.com','1','h')").run();
  old.close();
  const { openDb } = require("../server/db");
  const m = openDb(d);
  assert.deepEqual(m.prepare("SELECT email, role, password_hash FROM users").all(), [{ email: "old@example.com", role: "user", password_hash: "h" }]);
  assert.equal(m.prepare("SELECT COUNT(*) n FROM restaurants").get().n, 6);
  m.prepare("DELETE FROM restaurants").run();
  m.close();
  const again = openDb(d); // երկրորդ բացումը ոչինչ չի կրկնում
  assert.equal(again.prepare("SELECT COUNT(*) n FROM restaurants").get().n, 0);
  again.close();
  assert.equal(fs.readdirSync(d).filter(f => f.includes("backup")).length, 1);
  fs.rmSync(d, { recursive: true, force: true });
});

test("Երևանի ժամանակը կեսգիշերի մոտ", () => {
  assert.deepEqual(yerevanNow(new Date("2026-12-22T20:30:00Z")), { date: "2026-12-23", min: 30 });
});

test("ադմին API-ն փակ է հյուրի և սովորական օգտատիրոջ համար", async () => {
  for (const [m, u] of [["GET", "/bookings"], ["GET", "/restaurants"], ["POST", "/restaurants"], ["GET", "/messages"], ["POST", "/bookings"], ["PUT", "/restaurants/1/image"]]) {
    const body = m === "GET" ? undefined : {};
    assert.equal((await call(m, "/api/admin" + u, body)).status, 401);
    assert.equal((await call(m, "/api/admin" + u, body, user)).status, 403);
  }
  assert.equal((await call("GET", "/admin")).headers.get("location"), "/login?next=/admin");
  assert.equal((await call("GET", "/admin", undefined, user)).headers.get("location"), "/");
});

test("գրանցումը չի թույլատրում ինքնուրույն ադմին դառնալ", async () => {
  await call("POST", "/api/register", { firstName: "Ա", lastName: "Բ", email: "x@example.com", telephone: "091000000", password: "test-pass-1", role: "admin" });
  assert.equal(db.prepare("SELECT role FROM users WHERE email='x@example.com'").get().role, "user");
});

test("գրանցում և մուտք՝ httpOnly սեսիա, bcrypt հեշ, պատասխանում գաղտնի տվյալ չկա", async () => {
  const reg = await register("Hyur@Example.com");
  assert.equal(reg.status, 201);
  assert.match(reg.headers.get("set-cookie"), /HttpOnly/i);
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get("hyur@example.com");
  assert.match(row.password_hash, /^\$2[aby]\$/);
  assert.ok(row.created_at);
  const log = await call("POST", "/api/login", { email: "hyur@example.com", password: "test-pass-1" });
  assert.equal(log.status, 200);
  for (const cookie of [reg.cookie, log.cookie]) {
    const me = await call("GET", "/api/me", undefined, cookie);
    assert.equal(me.json.user.email, "hyur@example.com");
    const text = JSON.stringify([reg.json, log.json, me.json]);
    assert.ok(!text.includes(row.password_hash) && !text.includes("test-pass-1"));
  }
});

test("պրոֆիլ՝ /api/me-ի դաշտերը, մուտքի էջ տեղափոխելը և դուրս գալը", async () => {
  const toLogin = async cookie => {
    const r = await call("GET", "/profile", undefined, cookie);
    assert.equal(r.status, 302);
    assert.equal(r.headers.get("location"), "/login?next=/profile");
  };
  await toLogin();
  const { cookie } = await register("profile@example.com");
  assert.equal((await call("GET", "/profile", undefined, cookie)).status, 200);
  const me = (await call("GET", "/api/me", undefined, cookie)).json;
  assert.deepEqual(me, { authenticated: true, user: { firstName: "Անի", lastName: "Թեստ", email: "profile@example.com", telephone: "+374 91 000 000", role: "user" } });
  assert.equal((await call("POST", "/api/logout", undefined, cookie)).status, 200);
  assert.deepEqual((await call("GET", "/api/me", undefined, cookie)).json, { authenticated: false });
  await toLogin(cookie);
});

test("գրանցման և մուտքի սխալներ", async () => {
  const empty = await call("POST", "/api/register", {});
  assert.equal(empty.status, 400);
  assert.deepEqual(empty.json.errors, { firstName: "firstName", lastName: "lastName", email: "accountEmail", telephone: "accountPhone", password: "password" });
  const ok = { firstName: "Ա", lastName: "Բ", email: "phone@example.com", password: "test-pass-1" };
  for (const telephone of ["(091) 000-000", "1234567", "1234567890123456", "091abc00000", "091000000+"])
    assert.deepEqual((await call("POST", "/api/register", { ...ok, telephone })).json.errors, { telephone: "accountPhone" }, telephone);
  assert.equal((await call("POST", "/api/register", { ...ok, telephone: "+374 91-000-000" })).status, 201);
  const again = await call("POST", "/api/register", { ...ok, email: "PHONE@example.com", telephone: "091000000" });
  assert.equal(again.status, 409);
  assert.deepEqual(again.json.errors, { email: "emailTaken" });
  const wrongPass = await call("POST", "/api/login", { email: "phone@example.com", password: "wrong-pass" });
  const wrongMail = await call("POST", "/api/login", { email: "nobody@example.com", password: "test-pass-1" });
  assert.equal(wrongPass.status, 401);
  assert.equal(wrongMail.status, 401);
  assert.deepEqual(wrongPass.json, wrongMail.json);
  assert.deepEqual(wrongPass.json.errors, { password: "badLogin" });
  assert.equal((await call("POST", "/api/login", { email: "' OR 1=1 --", password: "x" })).status, 401);
});

test("գրանցման սխալների հայերեն տեքստերը", () => {
  const src = fs.readFileSync(path.join(__dirname, "../public/js/i18n.js"), "utf8");
  for (const [code, text] of Object.entries({
    firstName: "Գրեք ձեր անունը", lastName: "Գրեք ձեր ազգանունը", accountEmail: "Գրեք ճիշտ էլ. փոստ",
    accountPhone: "Գրեք ճիշտ հեռախոսահամար", password: "Գաղտնաբառը պետք է ունենա առնվազն 8 նիշ",
    emailTaken: "Այս էլ. փոստով հաշիվ արդեն կա", badLogin: "Էլ. փոստը կամ գաղտնաբառը սխալ է"
  })) assert.ok(src.includes(`"err.${code}": ["${text}"`), code);
});

test("ռեստորանի ստեղծում, փոփոխում, թաքցնում, ստուգումներ", async () => {
  const bad = await call("POST", "/api/admin/restaurants", { ...FORM, name_hy: "", closes: "13:00" }, admin);
  assert.deepEqual(bad.json.errors, { name_hy: "required", closes: "hoursOrder" });
  const { id } = await newRestaurant();
  const up = await call("PUT", `/api/admin/restaurants/${id}`, { ...FORM, name_hy: "Նոր անուն", active: false }, admin);
  assert.equal(up.json.restaurant.name.hy, "Նոր անուն");
  assert.equal((await call("GET", `/api/restaurants/${id}`)).status, 404);
  assert.equal((await book(id)).status, 404);
  assert.equal((await call("DELETE", `/api/admin/restaurants/${id}`, undefined, admin)).status, 200);
});

test("ժամերի հատում, հարևան ժամեր, չեղարկումն ազատում է սեղանը", async () => {
  const { id, tables: [t] } = await newRestaurant();
  const first = await book(id, { tableId: t.id });
  assert.equal(first.status, 201);
  for (const time of ["17:30", "18:30", "19:00", "20:00"]) assert.equal((await book(id, { tableId: t.id, time })).json.errors.table, "tableTaken", time);
  assert.equal((await book(id, { tableId: t.id, time: "17:00" })).status, 201);
  const av = await call("GET", `/api/restaurants/${id}/availability?date=2026-12-23`);
  assert.deepEqual(av.json.slots.find(s => s.time === "19:00").free, []);
  assert.equal(JSON.stringify(av.json).includes("Արամ"), false);
  assert.equal((await call("POST", `/api/bookings/${first.json.token}/cancel`)).json.booking.status, "cancelled");
  assert.equal((await book(id, { tableId: t.id })).status, 201);
  assert.equal((await call("POST", `/api/bookings/${first.json.token}/cancel`)).status, 409);
});

test("մեկ օգտատիրոջ ամրագրած սեղանը մյուսի մոտ զբաղված է", async () => {
  const { id, tables: [t] } = await newRestaurant();
  const other = (await register("other@example.com")).cookie;
  const free = async () => (await call("GET", `/api/restaurants/${id}/availability?date=2026-12-23`, undefined, other)).json.slots.find(s => s.time === "19:00").free;
  assert.deepEqual(await free(), [t.id]);
  assert.equal((await book(id, { tableId: t.id }, user)).status, 201);
  assert.deepEqual(await free(), []);
  const again = await book(id, { tableId: t.id }, other);
  assert.equal(again.status, 409);
  assert.deepEqual(again.json.errors, { table: "tableTaken" });
});

test("միաժամանակյա 10 հարցումից միայն մեկն է ստանում սեղանը", async () => {
  const { id } = await newRestaurant();
  const all = await Promise.all(Array.from({ length: 10 }, () => book(id)));
  assert.equal(all.filter(r => r.status === 201).length, 1);
  assert.equal(all.filter(r => r.status === 409).length, 9);
});

test("ժամի և օրվա սահմաններ", async () => {
  const { id } = await newRestaurant();
  assert.equal((await book(id, { time: "20:30" })).json.errors.time, "time"); // կավարտվեր 22:30
  assert.equal((await book(id, { time: "19:10" })).json.errors.time, "time");
  assert.equal((await book(id, { time: "11:30" })).json.errors.time, "time");
  assert.equal((await book(id, { date: "2026-12-22", time: "18:00" })).json.errors.time, "time"); // արդեն անցել է
  assert.equal((await book(id, { date: "2026-12-21" })).json.errors.date, "date");
  assert.equal((await book(id, { date: "2027-02-21" })).json.errors.date, "date");
  assert.equal((await book(id, { date: "2026-02-31" })).json.errors.date, "date");
  assert.equal((await book(id, { date: "2026-12-22", time: "18:30" })).status, 201);
  assert.equal((await book(id, { time: "20:00" })).status, 201);
});

test("սեղանի ընտրություն ըստ հյուրերի քանակի", async () => {
  const a = await newRestaurant([{ label: "Մեծ", seats: 8, shape: "square", x: 1, y: 1 }, { label: "Փոքր", seats: 2, shape: "round", x: 50, y: 50 }]);
  const auto = await book(a.id);
  assert.equal((await call("GET", `/api/bookings/${auto.json.token}`)).json.booking.table, "Փոքր");
  assert.equal((await book(a.id, { guests: 3, tableId: a.tables[1].id })).json.errors.table, "table");
  assert.equal((await book(a.id, { guests: 9 })).json.errors.table, "tooManyGuests");
  const b = await newRestaurant();
  assert.equal((await book(b.id, { tableId: a.tables[0].id })).status, 400); // ուրիշ ռեստորանի սեղան
});

test("ադմինի ամրագրումն անմիջապես հաստատված է, կարգավիճակների անցումներ", async () => {
  const { id } = await newRestaurant();
  const made = await call("POST", "/api/admin/bookings", { restaurantId: id, name: "Զանգով", phone: "091000000", date: "2026-12-24", time: "13:00", guests: 2 }, admin);
  assert.equal(made.status, 201);
  assert.equal(made.json.booking.status, "confirmed");
  const g = await book(id, {}, user);
  const listed = (await call("GET", `/api/admin/bookings?restaurant=${id}&status=pending`, undefined, admin)).json.bookings;
  assert.equal(listed.length, 1);
  const set = status => call("POST", `/api/admin/bookings/${listed[0].id}/status`, { status }, admin);
  assert.equal((await set("confirmed")).json.booking.status, "confirmed");
  assert.equal((await set("declined")).status, 409);
  assert.equal((await set("constructor")).status, 409);
  const mine = (await call("GET", "/api/my/bookings", undefined, user)).json.bookings;
  assert.equal(mine.find(b => b.token === g.json.token).status, "confirmed");
  assert.equal((await call("DELETE", `/api/admin/restaurants/${id}`, undefined, admin)).json.errors.form, "hasBookings");
});

test("սխալ token", async () => {
  assert.equal((await call("GET", "/api/bookings/nope")).status, 404);
  assert.equal((await call("POST", "/api/bookings/nope/cancel")).status, 404);
});

test("կարծիք՝ միայն գործող ամրագրումով և մեկ անգամ", async () => {
  const { id } = await newRestaurant();
  const { token } = (await book(id)).json;
  const send = () => call("POST", `/api/bookings/${token}/review`, { rating: 4, text: "Շատ լավ էր" });
  assert.equal((await send()).status, 201); // ադմինի հաստատումը պետք չէ
  assert.equal((await send()).status, 409);
  const r = (await call("GET", `/api/restaurants/${id}`)).json;
  assert.equal(r.restaurant.rating, 4);
  assert.equal(r.reviews[0].author, "Արամ");
  const latest = async () => (await call("GET", "/api/reviews")).json.reviews.filter(v => v.restaurant.id === id);
  assert.deepEqual((await latest()).map(v => [v.author, v.rating, v.restaurant.name.hy]), [["Արամ", 4, FORM.name_hy]]);
  const rid = (await call("GET", "/api/admin/reviews", undefined, admin)).json.reviews[0].id;
  await call("POST", `/api/admin/reviews/${rid}/hidden`, { hidden: true }, admin);
  assert.equal((await call("GET", `/api/restaurants/${id}`)).json.restaurant.reviewCount, 0);
  assert.deepEqual(await latest(), []);

  const other = (await book(id, { time: "12:00" })).json.token;
  await call("POST", `/api/bookings/${other}/cancel`);
  assert.equal((await call("POST", `/api/bookings/${other}/review`, { rating: 1, text: "Չեղարկված" })).status, 409);
});

test("առաջիկա ամրագրում ունեցող սեղանը չի հանվում", async () => {
  const { id, tables } = await newRestaurant();
  const { token } = (await book(id)).json;
  const save = list => call("PUT", `/api/admin/restaurants/${id}/tables`, { tables: list }, admin);
  const extra = { label: "9", seats: 2, shape: "round", x: 5, y: 5 };
  assert.equal((await save([extra])).json.errors.form, "tableHasBookings");
  assert.equal((await call("GET", `/api/restaurants/${id}`)).json.tables.length, 1);
  await call("POST", `/api/bookings/${token}/cancel`);
  assert.equal((await save([extra])).json.tables.length, 1);
  assert.equal((await call("GET", `/api/bookings/${token}`)).json.booking.table, tables[0].label);
  assert.equal((await save([{ ...extra, id: 999999 }])).status, 400);
});

test("նկար՝ միայն իրական JPG/PNG/WebP մինչև 5 ՄԲ", async () => {
  const { id } = await newRestaurant();
  const put = buf => call("PUT", `/api/admin/restaurants/${id}/image`, buf, admin, true);
  assert.equal((await put(Buffer.from("<svg onload=alert(1)></svg>"))).status, 400);
  assert.equal((await put(Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
  const ok = await put(png);
  assert.match(ok.json.restaurant.image, /^\/uploads\/[0-9a-f]{24}\.png$/);
  assert.equal((await fetch(base + ok.json.restaurant.image)).headers.get("content-type"), "image/png");
});

test("ցանկը նշում է ազատ տեղերը", async () => {
  const { id } = await newRestaurant();
  await book(id);
  const at = async time => (await call("GET", `/api/restaurants?date=2026-12-23&time=${time}&guests=2`)).json.restaurants.find(r => r.id === id).available;
  assert.equal(await at("19:00"), false);
  assert.equal(await at("14:00"), true);
});

test("հաճախության սահմանափակում", async () => {
  const msg = { name: "Անի", email: "a@example.com", text: "Բարև ձեզ, ունեմ հարց" };
  assert.equal((await call("POST", "/api/messages", msg)).status, 201);
  assert.equal((await call("POST", "/api/messages", msg)).status, 201);
  assert.equal((await call("POST", "/api/messages", msg)).status, 429);
});
