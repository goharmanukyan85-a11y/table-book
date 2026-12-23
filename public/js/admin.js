"use strict";

(async function () {
  const { el, t } = TB;
  const A = "/api/admin";
  const view = document.getElementById("view");
  const CUISINES = ["armenian", "georgian", "italian", "asian", "european", "seafood", "grill", "cafe", "vegetarian", "other"];
  const DISTRICTS = ["kentron", "arabkir", "ajapnyak", "avan", "davtashen", "erebuni", "kanaker", "malatia", "nor-nork", "nork-marash", "nubarashen", "shengavit", "other"];
  const TABS = ["bookings", "new", "restaurants", "reviews", "messages"];

  const user = await TB.me;
  if (!user || user.role !== "admin") { location.replace("/"); return; }

  const head = el("div.page-head"), tabs = el("nav.tabs"), body = el("div");
  view.append(head, tabs, body);
  const filters = { restaurant: "", date: "", status: "pending" };
  let dirtyHall = false, seq = 0, current = location.hash;

  const L = (key, forId) => el("label", { for: forId, "data-t": key }, t(key));
  const errBox = name => el("div.error", { "data-error-for": name, role: "alert" });
  const fail = d => TB.toast(TB.err(Object.values(d.errors)[0]), true);
  const option = (v, text, sel) => { const o = new Option(text, v); o.selected = sel; return o; };
  const allRestaurants = async () => { const d = await TB.api("GET", A + "/restaurants"); if (!d.ok) fail(d); return d.restaurants || []; };

  async function drawHead() {
    const s = await TB.api("GET", A + "/summary");
    head.replaceChildren(el("h1", null, t("nav.admin")), s.ok ? el("div.sums", null,
      [[s.pending, "a.sumPending"], [s.today, "a.sumToday"], [s.todayGuests, "a.sumGuests"]].map(([n, k]) => el("span", null, el("b", null, n), t(k)))) : "");
    return s;
  }

  // ---------- Բաժինների անցում՝ #bookings, #new, #restaurants, #restaurant/5 … ----------
  async function route() {
    if (dirtyHall && location.hash !== current) {
      const target = location.hash;
      history.replaceState(null, "", current || "#bookings");
      if (!await TB.confirm(t("a.unsaved"), t("a.leave"), t("a.stay"))) return;
      dirtyHall = false;
      location.hash = target;
      return;
    }
    current = location.hash;
    dirtyHall = false;
    const my = ++seq;
    const [name, arg] = current.slice(1).split("/");
    const tab = name === "restaurant" ? "restaurants" : TABS.includes(name) ? name : "bookings";
    TB.title(t("nav.admin"));
    tabs.replaceChildren(...TABS.map(x => el("a", { href: "#" + x, "aria-current": x === tab ? "page" : null }, t("a." + x))));
    drawHead();
    const content = name === "restaurant" ? await editor(arg) : await { bookings, new: newBooking, restaurants, reviews, messages }[tab]();
    if (my === seq) body.replaceChildren(content);
  }

  // ---------- Ամրագրումներ ----------
  async function bookings() {
    const rs = await allRestaurants();
    const listBox = el("div");
    const load = async () => {
      const d = await TB.api("GET", `${A}/bookings?` + new URLSearchParams(filters));
      if (!d.ok) return fail(d);
      listBox.replaceChildren(d.bookings.length ? el("ul.rows", null, d.bookings.map(row)) : el("p.empty", { style: { "margin-top": "20px" } }, t("a.noBookings")));
    };
    const set = async (b, status, question) => {
      if (question && !await TB.confirm(question, t(status === "declined" ? "a.decline" : "a.cancel"))) return;
      const d = await TB.api("POST", `${A}/bookings/${b.id}/status`, { status });
      if (!d.ok) fail(d);
      load(); drawHead();
    };
    const row = b => el("li", null,
      el("div", null,
        el("h3", null, b.name, el("span.badge." + b.status, null, t("status." + b.status))),
        el("div", null, `${TB.fmtDate(b.date)} (${TB.weekday(b.date)}), ${b.time}–${b.endTime}, ${t("guests", b.guests)}, ${t("table", b.table).toLocaleLowerCase()}`),
        el("div.muted", null, TB.pick(b.restaurant.name), ", ", el("a", { href: "tel:" + b.phone.replace(/[^+\d]/g, "") }, b.phone), b.createdBy === "admin" ? `, ${t("a.byAdmin")}` : ""),
        b.note ? el("div", null, `«${b.note}»`) : null),
      el("div.row", null,
        b.status === "pending" ? el("button.btn.small", { type: "button", onclick: () => set(b, "confirmed") }, t("a.confirm")) : null,
        b.status === "pending" ? el("button.btn.quiet.small", { type: "button", onclick: () => set(b, "declined", t("a.declineQ", b.name)) }, t("a.decline")) : null,
        b.status === "confirmed" ? el("button.btn.quiet.small", { type: "button", onclick: () => set(b, "cancelled", t("a.cancelQ", b.name)) }, t("a.cancel")) : null,
        el("a", { href: "/booking/" + b.token, target: "_blank" }, t("a.link"))));
    const on = key => e => { filters[key] = e.target.value; load(); };
    await load();
    return el("section", null,
      el("div.admin-filters", null,
        el("div", null, L("a.status", "xS"), el("select", { id: "xS", onchange: on("status") }, ["", "pending", "confirmed", "declined", "cancelled"].map(s => option(s, s ? t("status." + s) : t("a.allStatuses"), s === filters.status)))),
        el("div", null, L("a.restaurant", "xR"), el("select", { id: "xR", onchange: on("restaurant") }, option("", t("a.allRestaurants")), rs.map(r => option(r.id, TB.pick(r.name), String(r.id) === filters.restaurant)))),
        el("div", null, L("f.date", "xD"), el("input", { id: "xD", type: "date", value: filters.date, onchange: on("date") }))),
      el("p.hint", null, t("a.dateHint")), listBox);
  }

  // ---------- Նոր ամրագրում հյուրի փոխարեն ----------
  async function newBooking() {
    const rs = await allRestaurants();
    if (!rs.length) return el("p.empty", null, t("home.none"));
    const { date: today } = await TB.api("GET", A + "/summary");
    const slot = el("div");
    const select = el("select", { id: "nR", onchange: () => open() }, rs.map(r => option(r.id, TB.pick(r.name) + (r.active ? "" : ` (${t("a.hidden").toLocaleLowerCase()})`), String(r.id) === filters.restaurant)));
    async function open() {
      const id = select.value;
      const d = await TB.api("GET", `${A}/restaurants/${id}`);
      if (!d.ok) return fail(d);
      if (id !== select.value) return;
      slot.replaceChildren(TB.booker({
        admin: true, restaurant: d.restaurant, tables: d.tables, today,
        load: date => TB.api("GET", `${A}/restaurants/${id}/availability?date=${date}`),
        submit: p => TB.api("POST", A + "/bookings", { ...p, restaurantId: Number(id) }),
        done: x => {
          TB.toast(t("a.booked", x.booking.name, `${TB.fmtDate(x.booking.date)}, ${x.booking.time}`));
          Object.assign(filters, { status: "confirmed", restaurant: id, date: x.booking.date });
          location.hash = "#bookings";
        }
      }));
    }
    await open();
    return el("section.panel", null, el("div", { style: { "margin-bottom": "28px", "max-width": "420px" } }, L("a.restaurant", "nR"), select), slot);
  }

  // ---------- Ռեստորաններ ----------
  async function restaurants() {
    const rs = await allRestaurants();
    return el("section", null,
      el("a.btn", { href: "#restaurant/new" }, t("a.addRestaurant")),
      rs.length ? el("ul.rows", { style: { "margin-top": "14px" } }, rs.map(r => el("li", null,
        el("div.row", { style: { "flex-wrap": "nowrap", gap: "18px" } }, el("img.thumb", { src: r.image, alt: "" }),
          el("div", null, el("h3", null, TB.pick(r.name), r.active ? null : el("span.badge", null, t("a.hidden")), r.demo ? el("span.badge", null, t("home.demo")) : null),
            el("span.muted", null, `${t("cuisine." + r.cuisine)}, ${t("district." + r.district)}, ${r.opens}–${r.closes}`))),
        el("div.row", null, el("a.btn.quiet.small", { href: "#restaurant/" + r.id }, t("a.edit"))))))
        : el("p.empty", { style: { "margin-top": "20px" } }, t("home.none")));
  }

  async function editor(id) {
    const isNew = id === "new";
    let data = { restaurant: null, tables: [] };
    if (!isNew) {
      data = await TB.api("GET", `${A}/restaurants/${id}`);
      if (!data.ok) return el("p.empty", null, TB.err(data.errors.form));
    }
    const r = data.restaurant;
    const back = el("a", { href: "#restaurants" }, "← ", el("span", { "data-t": "a.back" }, t("a.back")));
    const title = el("h2", { style: { "font-size": "2rem", margin: "10px 0 0" } }, r ? TB.pick(r.name) : t("a.newRestaurant"));
    return el("section", null, back, title, el("div.editor", null,
      details(r, saved => {
        if (isNew) { location.hash = "#restaurant/" + saved.id; return; }
        title.textContent = TB.pick(saved.name);
        TB.toast(t("a.saved"));
      }),
      r ? photo(r) : null, r ? hall(r, data.tables) : null, r ? danger(r) : null));
  }

  function details(r, done) {
    const v = r || { name: {}, desc: {}, cuisine: "", district: "", address: "", phone: "", price: 2, opens: "12:00", closes: "23:00", duration: 120, active: true };
    const text = (name, key, value, props) => el("div" + (props && props.wide ? ".span" : ""), null, L(key, "e_" + name),
      el("input", { id: "e_" + name, name, value: value || "", maxlength: (props && props.max) || 80, type: (props && props.type) || "text" }), errBox(name));
    const area = (name, key, value) => el("div.span", null, L(key, "e_" + name), el("textarea", { id: "e_" + name, name, maxlength: 1500 }, value || ""), errBox(name));
    const sel = (name, key, opts) => el("div", null, L(key, "e_" + name), el("select", { id: "e_" + name, name }, opts), errBox(name));
    const times = value => Array.from({ length: 49 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`).map(x => option(x, x, x === value));
    const blank = () => option("", "", false);
    const form = el("form.panel", {
      novalidate: true, onsubmit: async e => {
        e.preventDefault();
        const btn = form.querySelector("button");
        btn.disabled = true;
        const p = Object.fromEntries(new FormData(form));
        p.price = Number(p.price); p.duration = Number(p.duration); p.active = form.elements.active.checked;
        const d = await TB.api(r ? "PUT" : "POST", A + "/restaurants" + (r ? "/" + r.id : ""), p);
        btn.disabled = false;
        TB.showErrors(form, d.errors);
        if (d.ok) done(d.restaurant);
      }
    }, el("h2", { "data-t": "a.main" }, t("a.main")), el("div.fields.two", null,
      text("name_hy", "a.nameHy", v.name.hy, { wide: true }), text("name_ru", "a.nameRu", v.name.ru), text("name_en", "a.nameEn", v.name.en),
      area("desc_hy", "a.descHy", v.desc.hy), area("desc_ru", "a.descRu", v.desc.ru), area("desc_en", "a.descEn", v.desc.en),
      sel("cuisine", "a.cuisine", [r ? null : blank(), ...CUISINES.map(c => option(c, t("cuisine." + c), c === v.cuisine))].filter(Boolean)),
      sel("district", "a.district", [r ? null : blank(), ...DISTRICTS.map(c => option(c, t("district." + c), c === v.district))].filter(Boolean)),
      text("address", "r.address", v.address, { max: 160 }), text("phone", "a.phoneOpt", v.phone, { max: 30, type: "tel" }),
      sel("opens", "a.opens", times(v.opens)), sel("closes", "a.closes", times(v.closes)),
      sel("duration", "a.duration", [60, 90, 120, 150, 180, 240, ...([60, 90, 120, 150, 180, 240].includes(v.duration) ? [] : [v.duration])].map(m => option(m, t("r.minutes", m), m === v.duration))),
      sel("price", "r.price", [1, 2, 3].map(p => option(p, t("price." + p), p === v.price))),
      el("label.check.span", null, el("input", { type: "checkbox", name: "active", checked: v.active }), el("span", { "data-t": "a.active" }, t("a.active"))),
      el("div.span.row", null, el("button.btn", { "data-t": r ? "a.save" : "a.create" }, t(r ? "a.save" : "a.create")),
        r && r.active ? el("a", { href: "/restaurant/" + r.id, target: "_blank", "data-t": "a.view" }, t("a.view")) : null, errBox("form"))));
    return form;
  }

  function photo(r) {
    const img = el("img", { src: r.image, alt: "" });
    const input = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: true });
    const remove = el("button.linkish", { type: "button", hidden: !r.hasPhoto, "data-t": "a.photoRemove", onclick: () => send("DELETE") }, t("a.photoRemove"));
    async function send(method, file) {
      if (file && file.size > 5 * 1024 * 1024) return fail({ errors: { image: "tooLarge" } });
      const d = await TB.api(method, `${A}/restaurants/${r.id}/image`, file);
      input.value = "";
      if (!d.ok) return fail(d);
      img.src = d.restaurant.image;
      remove.hidden = !d.restaurant.hasPhoto;
      TB.toast(t("a.saved"));
    }
    input.addEventListener("change", () => { if (input.files[0]) send("PUT", input.files[0]); });
    return el("section.panel", null, el("h2", { "data-t": "a.photo" }, t("a.photo")), el("div.photo-row", null, img,
      el("div", null, el("div.row", null, el("button.btn.quiet", { type: "button", "data-t": "a.photoPick", onclick: () => input.click() }, t("a.photoPick")), remove), input,
        el("p.hint", { "data-t": "a.photoHint" }, t("a.photoHint")))));
  }

  // ---------- Սրահի խմբագրիչ ----------
  function hall(r, saved) {
    let tables = saved.map(x => ({ ...x })), sel = null;
    const box = el("div.hall.edit"), tools = el("div.table-tools");
    const saveBtn = el("button.btn", { type: "button", onclick: save }, t("a.saveHall"));
    const clamp = n => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
    const touch = () => { dirtyHall = true; saveBtn.disabled = false; };

    function draw(focus) {
      box.replaceChildren(...tables.map(x => {
        const b = TB.seatTable(x);
        b.setAttribute("aria-pressed", String(x === sel));
        b.setAttribute("aria-label", `${t("table", x.label)}, ${t("seats", x.seats)}`);
        const place = () => { b.style.setProperty("--x", x.x); b.style.setProperty("--y", x.y); };
        b.addEventListener("pointerdown", e => {
          if (e.button) return;
          const area = box.getBoundingClientRect(), from = { x: x.x, y: x.y, px: e.clientX, py: e.clientY };
          b.setPointerCapture(e.pointerId);
          const move = m => {
            const nx = clamp(from.x + (m.clientX - from.px) / (area.width - 112) * 100), ny = clamp(from.y + (m.clientY - from.py) / (area.height - 104) * 100);
            if (nx !== x.x || ny !== x.y) { x.x = nx; x.y = ny; place(); touch(); }
          };
          b.addEventListener("pointermove", move);
          const end = () => b.removeEventListener("pointermove", move);
          b.addEventListener("pointerup", end, { once: true });
          b.addEventListener("pointercancel", end, { once: true });
        });
        b.addEventListener("click", () => { if (sel !== x) { sel = x; draw(true); } });
        b.addEventListener("keydown", e => {
          const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
          if (!d) return;
          e.preventDefault();
          x.x = clamp(x.x + d[0]); x.y = clamp(x.y + d[1]); place(); touch();
        });
        return b;
      }));
      if (focus && sel) box.children[tables.indexOf(sel)].focus({ preventScroll: true });
      drawTools();
      saveBtn.textContent = t("a.saveHall");
      saveBtn.disabled = !dirtyHall;
    }
    function drawTools() {
      if (!sel) return tools.replaceChildren(el("p.muted", null, t("a.hallHint")));
      const upd = fn => e => { fn(e.target.value); touch(); const keep = tools; const kids = [...keep.childNodes]; draw(); tools.replaceChildren(...kids); };
      tools.replaceChildren(
        el("div", null, L("a.label", "tL"), el("input", { id: "tL", value: sel.label, maxlength: 12, oninput: upd(v => { sel.label = v; }) })),
        el("div", null, L("a.seats", "tS"), el("select", { id: "tS", onchange: upd(v => { sel.seats = Number(v); }) }, Array.from({ length: 20 }, (_, i) => option(i + 1, i + 1, i + 1 === sel.seats)))),
        el("div", null, L("a.shape", "tF"), el("select", { id: "tF", onchange: upd(v => { sel.shape = v; }) }, ["round", "square"].map(s => option(s, t("a." + s), s === sel.shape)))),
        el("button.btn.quiet", { type: "button", onclick: () => { tables = tables.filter(x => x !== sel); sel = null; touch(); draw(); } }, t("a.removeTable")));
    }
    function add() {
      let n = tables.length + 1;
      while (tables.some(x => x.label === String(n))) n++;
      // Նոր սեղանը դնում ենք առաջին ազատ տեղում
      let spot = { x: 50, y: 50 }, best = -1;
      for (let y = 10; y <= 90; y += 20) for (let x = 6; x <= 94; x += 11) {
        const near = Math.min(...tables.map(o => Math.hypot((o.x - x) * 2, o.y - y)), 60);
        if (near > best) { best = near; spot = { x, y }; }
      }
      sel = { id: null, label: String(n), seats: 4, shape: "round", ...spot };
      tables.push(sel); touch(); draw(true);
    }
    async function save() {
      saveBtn.disabled = true;
      const d = await TB.api("PUT", `${A}/restaurants/${r.id}/tables`, { tables });
      if (!d.ok) { saveBtn.disabled = false; return fail(d); }
      tables = d.tables.map(x => ({ ...x })); sel = null; dirtyHall = false;
      draw(); TB.toast(t("a.saved"));
    }
    draw();
    return el("section.panel", null, el("h2", { "data-t": "a.hall" }, t("a.hall")), box, tools,
      el("div.row", { style: { "margin-top": "18px" } }, el("button.btn.quiet", { type: "button", "data-t": "a.addTable", onclick: add }, t("a.addTable")), saveBtn));
  }

  const danger = r => el("div", null, el("button.linkish", {
    type: "button", "data-t": "a.delete", onclick: async () => {
      if (!await TB.confirm(t("a.deleteQ", TB.pick(r.name)), t("a.delete"))) return;
      const d = await TB.api("DELETE", `${A}/restaurants/${r.id}`);
      if (!d.ok) return fail(d);
      dirtyHall = false;
      location.hash = "#restaurants";
    }
  }, t("a.delete")));

  // ---------- Կարծիքներ և հաղորդագրություններ ----------
  async function reviews() {
    const d = await TB.api("GET", A + "/reviews");
    if (!d.ok || !d.reviews.length) return el("p.empty", null, d.ok ? t("a.noReviews") : TB.err(d.errors.form));
    return el("ul.rows", null, d.reviews.map(v => el("li", null,
      el("div", null, el("h3", null, v.author, TB.stars(v.rating), v.hidden ? el("span.badge", null, t("a.hidden")) : null),
        el("div.muted", null, `${TB.pick(v.restaurant)}, ${TB.fmtDate(v.date, true)}`), el("p", null, v.text)),
      el("button.btn.quiet.small", {
        type: "button", onclick: async () => {
          const x = await TB.api("POST", `${A}/reviews/${v.id}/hidden`, { hidden: !v.hidden });
          if (x.ok) route(); else fail(x);
        }
      }, t(v.hidden ? "a.show" : "a.hide")))));
  }
  async function messages() {
    const d = await TB.api("GET", A + "/messages");
    if (!d.ok || !d.messages.length) return el("p.empty", null, d.ok ? t("a.noMessages") : TB.err(d.errors.form));
    return el("ul.rows", null, d.messages.map(m => el("li", null, el("div", null,
      el("h3", null, m.name), el("div.muted", null, el("a", { href: "mailto:" + m.email }, m.email), `, ${TB.fmtDate(m.date, true)}`),
      el("p", { style: { "white-space": "pre-line" } }, m.text)))));
  }

  addEventListener("hashchange", route);
  addEventListener("beforeunload", e => { if (dirtyHall) e.preventDefault(); });
  // Խմբագրիչում լեզուն փոխելիս չմուտքագրված տվյալները չենք կորցնում. թարմանում են միայն պիտակները
  document.addEventListener("tb:lang", () => {
    if (location.hash.startsWith("#restaurant/") || location.hash === "#new") {
      drawHead();
      const f = body.querySelector(".booker");
      if (f && f.refresh) f.refresh();
      [...tabs.children].forEach((a, i) => { a.textContent = t("a." + TABS[i]); });
    } else route();
  });
  route();
})();
