"use strict";

// GitHub Pages-ի դեմո. սերվերի փոխարեն աշխատում է բրաուզերում և տվյալները պահում localStorage-ում։
// Պատասխաններն ու սխալների կոդերը նույնն են, ինչ server/public-api.js, bookings.js և auth.js-ում։
// TB.demoData-ն և TB.demoUtil-ը (server/util.js) ավելացնում է scripts/build-pages.js-ը։
(function () {
  const { base, restaurants, tables } = TB.demoData;
  const { EMAIL_RE, MAX_DAYS, SLOT, str, isPhone, yerevanNow, addDays, isDate, toMin, toTime } = TB.demoUtil;
  const KEY = "tablebook-demo";

  // ---------- Հասցեներ. /restaurant/3?date=… → /table-book/restaurant.html?id=3&date=… ----------
  TB.url = path => {
    if (!/^\/(?!\/)/.test(path)) return path;
    const [, page, id, query, hash] = /^\/([^/?#]*)(?:\/([^?#]*))?(?:\?([^#]*))?(#.*)?$/.exec(path) || [];
    if (id !== undefined && !["restaurant", "booking"].includes(page)) return base + path; // ֆայլ, օրինակ՝ /img/cover-1.svg
    const search = [id && "id=" + id, query].filter(Boolean).join("&");
    return base + "/" + (page ? page + ".html" : "") + (search ? "?" + search : "") + (hash || "");
  };
  TB.routeId = () => new URLSearchParams(location.search).get("id") || "";

  // ---------- Տեքստեր, որոնք դեմոյում այլ են ----------
  const TEXT = {
    note: ["Սա դեմո տարբերակ է։ Ամրագրումներն ու հաղորդագրությունները ոչ մեկին չեն ուղարկվում և պահվում են միայն այս բրաուզերում։ Իրական գաղտնաբառ մի գրեք։",
      "Это демоверсия. Брони и сообщения никому не отправляются и хранятся только в этом браузере. Не вводите настоящий пароль.",
      "This is a demo. Bookings and messages aren't sent to anyone and stay in this browser only. Don't enter a real password."],
    "home.contactText": ["Դեմոյում հաղորդագրությունը ոչ մեկին չի ուղարկվում. կարող եք փորձել, թե ինչպես է աշխատում ձևը։",
      "В демоверсии сообщение никому не отправляется: можно просто проверить, как работает форма.",
      "In the demo your message isn't sent to anyone. You can try out how the form works."],
    "home.sent": ["Ձևն աշխատեց։ Դեմոյում հաղորդագրությունը ոչ մեկին չի ուղարկվել։", "Форма сработала. В демоверсии сообщение никому не отправлено.", "The form worked. In the demo, no message was sent."],
    "b.pendingT": ["Դեմո ամրագրումը պահված է", "Демо-бронь сохранена", "Demo booking saved"],
    "b.pending": ["Իրական սեղան չի ամրագրվել։ Դեմոյում վիճակը կմնա «սպասում է»։", "Настоящий столик не забронирован. В демоверсии статус останется «ожидает».", "No real table was booked. In the demo the status stays pending."],
    "b.save": ["Ամրագրումը երևում է միայն այս բրաուզերում։", "Бронь видна только в этом браузере.", "This booking is visible only in this browser."]
  };
  const t = TB.t;
  TB.t = (key, ...args) => (TEXT[key] ? TEXT[key][TB.LANGS.indexOf(TB.lang)] : t(key, ...args));

  const note = document.createElement("p");
  note.setAttribute("role", "note");
  note.style.cssText = "padding:10px 20px;text-align:center;font-size:.9rem;background:var(--wait-bg);color:var(--wait)";
  const showNote = () => { note.textContent = TB.t("note"); };
  showNote();
  document.addEventListener("tb:lang", showNote);
  document.getElementById("top").after(note);

  // ---------- Պահեստ ----------
  let memory = null; // եթե բրաուզերն արգելում է localStorage-ը
  const load = () => {
    let s = memory;
    try { s = JSON.parse(localStorage.getItem(KEY)) || s; } catch (e) {}
    return { users: [], bookings: [], userId: null, ...s };
  };
  const save = s => {
    memory = s;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  };

  const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  async function hash(password, salt) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 210000 }, key, 256)));
  }

  // ---------- Ամրագրումներ ----------
  const ok = (data, status = 200) => ({ ok: true, status, errors: null, ...data });
  const fail = (status, errors) => ({ ok: false, status, errors });
  const now = () => yerevanNow(new Date());
  const live = b => b.status === "pending" || b.status === "confirmed";
  const inRange = date => { const today = now().date; return isDate(date) && date >= today && date <= addDays(today, MAX_DAYS); };
  const taken = (s, tableId, date, start, end) => s.bookings.some(b => live(b) && b.tableId === tableId && b.date === date && b.start < end && start < b.end);

  function availability(s, r, date) {
    const cur = now(), slots = [];
    for (let m = toMin(r.opens); m + r.duration <= toMin(r.closes); m += SLOT) {
      const past = date < cur.date || (date === cur.date && m <= cur.min);
      slots.push({ time: toTime(m), past, free: past ? [] : tables[r.id].filter(x => !taken(s, x.id, date, m, m + r.duration)).map(x => x.id) });
    }
    return slots;
  }

  const reviewed = s => s.bookings.filter(b => b.review).sort((a, b) => b.review.at - a.review.at); // նորերը սկզբում
  const reviewJson = b => ({ author: b.name.split(/\s+/)[0], rating: b.review.rating, text: b.review.text, date: b.review.date });
  const reviewsOf = (s, r) => reviewed(s).filter(b => b.restaurantId === r.id).map(reviewJson);
  const latestReviews = s => reviewed(s).slice(0, 6).map(b => {
    const { id, name } = restaurants.find(x => x.id === b.restaurantId);
    return { ...reviewJson(b), restaurant: { id, name } };
  });
  function withRating(s, r) {
    const list = reviewsOf(s, r);
    const avg = list.reduce((sum, v) => sum + v.rating, 0) / list.length;
    return { ...r, rating: list.length ? Math.round(avg * 10) / 10 : null, reviewCount: list.length };
  }
  function review(s, b, body) {
    if (!bookingJson(b).canReview) return fail(409, { form: "cannotReview" });
    const rating = Number(body.rating), text = str(body.text).trim(), errors = {};
    if (![1, 2, 3, 4, 5].includes(rating)) errors.rating = "rating";
    if (text.length < 5 || text.length > 500) errors.text = "review";
    if (Object.keys(errors).length) return fail(400, errors);
    b.review = { rating, text, date: now().date, at: Date.now() };
    save(s);
    return ok({ booking: bookingJson(b) }, 201);
  }

  function bookingJson(b) {
    const r = restaurants.find(x => x.id === b.restaurantId), cur = now();
    return {
      restaurant: { id: r.id, name: r.name, address: r.address, phone: r.phone, active: true },
      table: tables[r.id].find(x => x.id === b.tableId).label, name: b.name, guests: b.guests, note: b.note,
      date: b.date, time: toTime(b.start), endTime: toTime(b.end), status: b.status,
      canCancel: live(b) && b.date + toTime(b.start) > cur.date + toTime(cur.min),
      canReview: live(b) && !b.review, review: b.review ? { rating: b.review.rating, text: b.review.text } : null
    };
  }

  function book(s, r, body) {
    const errors = {};
    const name = str(body.name).trim(), phone = str(body.phone).trim(), text = str(body.note).trim();
    const date = str(body.date), start = toMin(body.time), guests = Number(body.guests), cur = now(), opens = toMin(r.opens);
    if (name.length < 2 || name.length > 80) errors.name = "name";
    if (!isPhone(phone)) errors.phone = "phone";
    if (text.length > 300) errors.note = "tooLong";
    if (!inRange(date)) errors.date = "date";
    if (!Number.isInteger(guests) || guests < 1 || guests > 20) errors.guests = "guests";
    if (start === null || start < opens || start + r.duration > toMin(r.closes) || (start - opens) % SLOT ||
        (date === cur.date && start <= cur.min)) errors.time = "time";
    if (Object.keys(errors).length) return fail(400, errors);

    const end = start + r.duration;
    const fits = tables[r.id].filter(x => x.seats >= guests).sort((a, b) => a.seats - b.seats || a.id - b.id);
    const free = fits.filter(x => !taken(s, x.id, date, start, end));
    let table = free[0]; // ամենափոքր հարմար սեղանը
    if (body.tableId == null || body.tableId === "") {
      if (!table) return fail(409, { table: fits.length ? "noTables" : "tooManyGuests" });
    } else {
      const id = Number(body.tableId);
      if (!fits.some(x => x.id === id)) return fail(400, { table: "table" });
      table = free.find(x => x.id === id);
      if (!table) return fail(409, { table: "tableTaken" });
    }
    const token = random(18);
    s.bookings.push({ token, restaurantId: r.id, tableId: table.id, userId: s.userId, name, phone, note: text, guests, date, start, end, status: "pending" });
    save(s);
    return ok({ token }, 201);
  }

  // ---------- Հաշիվներ ----------
  async function register(body) {
    const v = { firstName: str(body.firstName).trim(), lastName: str(body.lastName).trim(), email: str(body.email).trim().toLowerCase(), telephone: str(body.telephone).trim() };
    const password = str(body.password), errors = {};
    if (!v.firstName || v.firstName.length > 60) errors.firstName = "firstName";
    if (!v.lastName || v.lastName.length > 60) errors.lastName = "lastName";
    if (!EMAIL_RE.test(v.email) || v.email.length > 254) errors.email = "accountEmail";
    if (!/^[0-9+ -]+$/.test(v.telephone) || !isPhone(v.telephone)) errors.telephone = "accountPhone";
    if (password.length < 8) errors.password = "password";
    else if (new TextEncoder().encode(password).length > 72) errors.password = "passwordMax";
    if (Object.keys(errors).length) return fail(400, errors);
    if (load().users.some(u => u.email === v.email)) return fail(409, { email: "emailTaken" });
    const salt = random(16), passwordHash = await hash(password, salt);
    const s = load(), id = random(8);
    s.users.push({ id, ...v, salt, hash: passwordHash });
    s.userId = id;
    save(s);
    return ok({}, 201);
  }

  async function login(body) {
    const email = str(body.email).trim().toLowerCase();
    const u = load().users.find(x => x.email === email);
    if (!u || await hash(str(body.password), u.salt) !== u.hash) return fail(401, { password: "badLogin" });
    save({ ...load(), userId: u.id });
    return ok({});
  }

  function message(body) {
    const name = str(body.name).trim(), email = str(body.email).trim(), text = str(body.text).trim(), errors = {};
    if (name.length < 2 || name.length > 80) errors.name = "name";
    if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "email";
    if (text.length < 10 || text.length > 1000) errors.text = "message";
    return Object.keys(errors).length ? fail(400, errors) : ok({}, 201);
  }

  // ---------- API ----------
  async function route(method, url, body = {}) {
    const { pathname, searchParams: q } = new URL(url, location.origin);
    const [, , kind, id, action] = pathname.split("/");
    const s = load();
    const user = s.users.find(u => u.id === s.userId);
    const is = (m, k) => method === m && kind === k;

    if (is("GET", "me")) {
      if (!user) return ok({ authenticated: false });
      const { firstName, lastName, email, telephone } = user;
      return ok({ authenticated: true, user: { firstName, lastName, email, telephone, role: "user" } });
    }
    if (is("POST", "register")) return register(body);
    if (is("POST", "login")) return login(body);
    if (is("POST", "logout")) { save({ ...s, userId: null }); return ok({}); }
    if (is("POST", "messages")) return message(body);
    if (is("GET", "my")) {
      if (!user) return fail(401, { form: "loginRequired" });
      const mine = s.bookings.filter(b => b.userId === user.id).sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start);
      return ok({ bookings: mine.map(b => ({ token: b.token, ...bookingJson(b) })) });
    }
    if (is("GET", "reviews")) return ok({ reviews: latestReviews(s) });
    if (is("GET", "restaurants") && !id) {
      const date = str(q.get("date")), start = toMin(q.get("time")), guests = Number(q.get("guests")) || 1;
      const check = isDate(date) && start !== null;
      return ok({
        today: now().date,
        restaurants: restaurants.map(x => withRating(s, x)).map(r => {
          if (!check) return r;
          const slot = inRange(date) && availability(s, r, date).find(x => x.time === toTime(start));
          return { ...r, available: Boolean(slot && tables[r.id].some(x => x.seats >= guests && slot.free.includes(x.id))) };
        })
      });
    }
    if (kind === "restaurants") {
      const r = restaurants.find(x => x.id === Number(id));
      if (!r) return fail(404, { form: "notFound" });
      if (method === "GET" && !action) return ok({ restaurant: withRating(s, r), tables: tables[r.id], reviews: reviewsOf(s, r), today: now().date });
      if (method === "GET" && action === "availability") {
        const date = str(q.get("date"));
        return inRange(date) ? ok({ slots: availability(s, r, date) }) : fail(400, { date: "date" });
      }
      if (method === "POST" && action === "bookings") return book(s, r, body);
    }
    if (kind === "bookings") {
      const b = s.bookings.find(x => x.token === id);
      if (!b) return fail(404, { form: "notFound" });
      if (method === "GET") return ok({ booking: bookingJson(b) });
      if (action === "review") return review(s, b, body);
      if (action === "cancel") {
        if (!bookingJson(b).canCancel) return fail(409, { form: "cannotCancel" });
        b.status = "cancelled";
        save(s);
        return ok({ booking: bookingJson(b) });
      }
    }
    return fail(404, { form: "notFound" });
  }
  TB.demoApi = (method, url, body) => route(method, url, body).catch(() => fail(500, { form: "server" }));
})();
