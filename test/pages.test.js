"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { build, BASE } = require("../scripts/build-pages");

let out;
before(() => { out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), "tablebook-dist-")), "dist")); });
after(() => fs.rmSync(path.dirname(out), { recursive: true, force: true }));

// Դեմոն աշխատեցնում ենք առանց բրաուզերի՝ ամենապարզ փոխարինիչներով
function demo() {
  const store = new Map();
  const node = { setAttribute() {}, style: {}, after() {} };
  const TB = { LANGS: ["hy", "ru", "en"], lang: "hy", t: k => k };
  const ctx = vm.createContext({
    TB, URL, URLSearchParams, TextEncoder, crypto, Intl, console, setInterval,
    location: { origin: "https://example.test", search: "?id=3" },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { createElement: () => node, getElementById: () => node, addEventListener() {} }
  });
  for (const f of ["demo-data.js", "demo.js"]) vm.runInContext(fs.readFileSync(path.join(out, "js", f), "utf8"), ctx);
  return { TB, store, api: async (...a) => JSON.parse(JSON.stringify(await TB.demoApi(...a))) };
}

test("դեմոյի բոլոր տեղային հասցեները գոյություն ունեն, ադմին չկա", () => {
  const pages = fs.readdirSync(out).filter(f => f.endsWith(".html"));
  assert.ok(pages.includes("index.html") && pages.includes("restaurant.html"));
  const urls = [];
  for (const p of pages) {
    const text = fs.readFileSync(path.join(out, p), "utf8");
    assert.match(text, /demo-data\.js[\s\S]*demo\.js[\s\S]*common\.js/, p);
    for (const m of text.matchAll(/(?:href|src)="(\/[^"]*)"/g)) urls.push(m[1]);
  }
  for (const m of fs.readFileSync(path.join(out, "css/site.css"), "utf8").matchAll(/url\((\/[^)]*)\)/g)) urls.push(m[1]);
  assert.ok(urls.length > 20);
  for (const u of new Set(urls)) {
    assert.ok(u.startsWith(BASE + "/"), u);
    assert.ok(fs.existsSync(path.join(out, u.slice(BASE.length))), u);
  }
  assert.ok(!fs.existsSync(path.join(out, "admin.html")) && !fs.existsSync(path.join(out, "js/admin.js")));
});

test("դեմոյի հասցեների փոխակերպում", () => {
  const { TB } = demo();
  const cases = {
    "/": "/", "/#contact": "/#contact", "/about": "/about.html", "/login?next=/profile": "/login.html?next=/profile",
    "/restaurant/3?date=2027-01-01&guests=2": "/restaurant.html?id=3&date=2027-01-01&guests=2",
    "/booking/abc": "/booking.html?id=abc", "/img/cover-1.svg": "/img/cover-1.svg"
  };
  for (const [from, to] of Object.entries(cases)) assert.equal(TB.url(from), BASE + to);
  for (const same of ["#main", "tel:+374", "mailto:a@b.c", "https://example.com/"]) assert.equal(TB.url(same), same);
  assert.equal(TB.routeId(), "3");
});

test("դեմոյի ամրագրում և չեղարկում", async () => {
  const { api } = demo();
  const { restaurants, today } = await api("GET", "/api/restaurants");
  assert.equal(restaurants.length, 6);
  const url = `/api/restaurants/${restaurants[0].id}`;
  const date = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10);
  const { tables } = await api("GET", url);
  const p = { name: "Անի", phone: "091000000", date, time: "19:00", guests: 2, tableId: tables[0].id };
  assert.deepEqual((await api("POST", url + "/bookings", { ...p, name: "", phone: "1", time: "03:00" })).errors, { name: "name", phone: "phone", time: "time" });
  const made = await api("POST", url + "/bookings", p);
  assert.equal(made.status, 201);
  assert.deepEqual((await api("POST", url + "/bookings", p)).errors, { table: "tableTaken" });
  const free = async () => (await api("GET", `${url}/availability?date=${date}`)).slots.find(s => s.time === "19:00").free.includes(tables[0].id);
  assert.equal(await free(), false);
  assert.equal((await api("GET", "/api/bookings/" + made.token)).booking.status, "pending");
  assert.equal((await api("POST", `/api/bookings/${made.token}/cancel`)).booking.status, "cancelled");
  assert.equal(await free(), true);
  assert.equal((await api("GET", "/api/bookings/none")).status, 404);
});

test("դեմոյի կարծիք և գնահատական", async () => {
  const { api } = demo();
  const { restaurants: [r], today } = await api("GET", "/api/restaurants");
  assert.equal(r.reviewCount, 0);
  const url = `/api/restaurants/${r.id}`;
  const date = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10);
  const { token } = await api("POST", url + "/bookings", { name: "Անի Թեստ", phone: "091000000", date, time: "19:00", guests: 2 });
  const send = body => api("POST", `/api/bookings/${token}/review`, body);
  assert.deepEqual((await send({ rating: 0, text: "" })).errors, { rating: "rating", text: "review" });
  assert.equal((await send({ rating: 4, text: "Շատ լավ էր" })).status, 201);
  assert.equal((await send({ rating: 5, text: "Շատ լավ էր" })).status, 409);
  const d = await api("GET", url);
  assert.deepEqual(d.reviews, [{ author: "Անի", rating: 4, text: "Շատ լավ էր", date: today }]);
  assert.deepEqual([d.restaurant.rating, d.restaurant.reviewCount], [4, 1]);
  assert.deepEqual((await api("GET", "/api/reviews")).reviews, [{ ...d.reviews[0], restaurant: { id: r.id, name: r.name } }]);
  assert.equal((await api("GET", "/api/restaurants")).restaurants[0].rating, 4);
});

test("դեմոյի հաշիվ. գաղտնաբառը բաց չի պահվում", async () => {
  const { api, store } = demo();
  const u = { firstName: "Ա", lastName: "Բ", email: "A@example.com", telephone: "091000000", password: "test-pass-1" };
  assert.deepEqual((await api("POST", "/api/register", {})).errors, { firstName: "firstName", lastName: "lastName", email: "accountEmail", telephone: "accountPhone", password: "password" });
  assert.equal((await api("POST", "/api/register", u)).status, 201);
  assert.ok(![...store.values()].join().includes(u.password));
  assert.deepEqual((await api("POST", "/api/register", u)).errors, { email: "emailTaken" });
  assert.equal((await api("GET", "/api/me")).user.email, "a@example.com");
  await api("POST", "/api/logout");
  assert.equal((await api("GET", "/api/my/bookings")).status, 401);
  assert.deepEqual((await api("POST", "/api/login", { ...u, password: "wrong-pass" })).errors, { password: "badLogin" });
  assert.equal((await api("POST", "/api/login", u)).ok, true);
  assert.equal((await api("GET", "/api/me")).authenticated, true);
});
