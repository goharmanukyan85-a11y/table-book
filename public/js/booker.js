"use strict";

// Ամրագրման գործիք՝ օր → հյուրեր → ժամ → սեղան → տվյալներ
// opts: { restaurant, tables, today, start: {date, time, guests}, prefill, load(date), submit(payload), done(result) }
TB.booker = opts => {
  const { el, t } = TB;
  const { restaurant, tables, today } = opts;
  const maxSeats = Math.max(0, ...tables.map(x => x.seats));
  if (!maxSeats) return el("p.empty", { "data-t": "w.noLayout" }, t("w.noLayout"));

  const start = opts.start || {};
  const last = TB.addDays(today, 60);
  const st = {
    date: start.date >= today && start.date <= last ? start.date : today,
    guests: Math.min(maxSeats, Math.max(1, Number(start.guests) || 2)),
    time: start.time || null, table: null, slots: null, error: null
  };
  let seq = 0, busy = false;

  const days = el("div.days"), dateInput = el("input", { type: "date", min: today, max: last });
  const guestsBox = el("div.stepper"), slotsBox = el("div"), hallBox = el("div");
  const summary = el("strong", { "aria-live": "polite" }), submitBtn = el("button.btn", { type: "submit" });
  const L = (key, id) => el(id ? "label" : "h3", { "data-t": key, for: id }, t(key));
  const field = (id, name, key, type, props) => el("div", null, L(key, id),
    el("input", { id, name, type, "aria-describedby": id + "E", ...props }),
    el("div.error", { id: id + "E", "data-error-for": name, role: "alert" }));

  const form = el("form.booker", { novalidate: true },
    el("div.day-guests", null,
      el("section", null, L("f.date"), days,
        el("label.day-other", null, el("span", { "data-t": "w.otherDate" }, t("w.otherDate")), dateInput)),
      el("section", null, L("f.guests"), guestsBox)),
    el("section", null, L("w.pickTime"), slotsBox),
    el("section", null, L("w.pickTable"), hallBox, el("div.error", { "data-error-for": "table", role: "alert" })),
    el("section", null, L("w.details"), el("div.fields.two", null,
      field("bName", "name", "f.name", "text", { autocomplete: opts.admin ? "off" : "name", maxlength: 80 }),
      field("bPhone", "phone", "f.phone", "tel", { autocomplete: opts.admin ? "off" : "tel", maxlength: 30, placeholder: "+374 91 234567" }),
      el("div.span", null, L("f.note", "bNote"), el("input", { id: "bNote", name: "note", maxlength: 300 })))),
    el("div.confirm-bar", null, summary, submitBtn, el("div.error.span", { "data-error-for": "form", role: "alert" })));

  const slot = () => st.slots && st.slots.find(s => s.time === st.time);
  const fits = s => s.free.filter(id => tables.find(x => x.id === id && x.seats >= st.guests));

  async function load() {
    const my = ++seq;
    st.slots = null; st.error = null;
    refresh();
    const d = await opts.load(st.date);
    if (my !== seq) return; // արդեն ընտրվել է ուրիշ օր
    if (d.ok) st.slots = d.slots; else st.error = Object.values(d.errors)[0];
    refresh();
  }

  // Լուռ թարմացում. ուրիշների նոր ամրագրումները երևում են առանց էջը վերաբեռնելու
  async function sync() {
    if (busy || (!st.slots && !st.error)) return;
    const my = seq;
    const d = await opts.load(st.date);
    if (my !== seq || busy || !d.ok || JSON.stringify(d.slots) === JSON.stringify(st.slots)) return;
    const next = d.slots.find(s => s.time === st.time);
    const lost = st.table && next && !next.past && !next.free.includes(st.table);
    const active = document.activeElement;
    const box = [days, guestsBox, slotsBox, hallBox].find(x => x.contains(active));
    st.slots = d.slots; st.error = null;
    refresh();
    // Կոճակները նորից են ստեղծվում, ուստի ֆոկուսը վերադարձնում ենք նույն կոճակին
    const same = box && [...box.querySelectorAll("button")].find(b => b.textContent === active.textContent);
    if (same) same.focus({ preventScroll: true });
    if (lost) TB.toast(TB.err("tableTaken"), true);
  }
  function autoSync() {
    const run = () => {
      if (!form.isConnected) { // ձևը հանվել է էջից (ադմին վահանակ)
        clearInterval(timer);
        document.removeEventListener("visibilitychange", run);
      } else if (!document.hidden) sync();
    };
    const timer = setInterval(run, 15000);
    document.addEventListener("visibilitychange", run);
  }

  function refresh() {
    // Ընտրված ժամը կամ սեղանը հանվում է, եթե այլևս չի համապատասխանում
    if (st.slots) {
      const s = slot();
      if (!s || !fits(s).length) st.time = null;
      if (st.table && (!st.time || !fits(slot()).includes(st.table))) st.table = null;
    }
    dateInput.value = st.date;
    const list = Array.from({ length: 10 }, (_, i) => TB.addDays(today, i));
    if (!list.includes(st.date)) list.unshift(st.date);
    const pressed = days.contains(document.activeElement);
    days.replaceChildren(...list.map(d => el("button.day", {
      type: "button", "aria-pressed": String(d === st.date), "aria-label": TB.fmtDate(d),
      onclick: () => { st.date = d; load(); }
    }, d === today ? t("w.today") : TB.weekday(d), el("b", null, Number(d.slice(8))))));
    if (pressed) days.querySelector("[aria-pressed=true]").focus();

    const step = (n, key, sign) => el("button", {
      type: "button", "aria-label": t(key), disabled: n < 1 || n > maxSeats,
      onclick: () => { st.guests = n; refresh(); const b = guestsBox.children[sign > 0 ? 2 : 0]; (b.disabled ? guestsBox.children[sign > 0 ? 0 : 2] : b).focus(); }
    }, sign > 0 ? "+" : "−");
    guestsBox.replaceChildren(step(st.guests - 1, "w.fewer", -1), el("output", { "aria-live": "polite" }, t("guests", st.guests)), step(st.guests + 1, "w.more", 1));

    drawSlots();
    drawHall();
    const table = tables.find(x => x.id === st.table);
    summary.textContent = st.time && table
      ? `${TB.fmtDate(st.date)}, ${st.time}, ${t("guests", st.guests)}, ${t("table", table.label).toLocaleLowerCase()}`
      : t("w.chooseAll");
    submitBtn.textContent = t(busy ? "w.submitting" : "w.submit");
    submitBtn.disabled = busy || !st.time || !table;
  }

  function drawSlots() {
    if (st.error) return slotsBox.replaceChildren(el("p.error", { role: "alert" }, TB.err(st.error)));
    if (!st.slots) return slotsBox.replaceChildren(el("p.muted", null, t("loading")));
    const open = st.slots.filter(s => !s.past);
    if (!open.some(s => fits(s).length)) return slotsBox.replaceChildren(el("p.muted", null, t("w.noTimes")));
    slotsBox.replaceChildren(el("div.slots", null, open.map(s => el("button.slot", {
      type: "button", "aria-pressed": String(s.time === st.time), disabled: !fits(s).length,
      onclick: () => { st.time = s.time; refresh(); slotsBox.querySelector("[aria-pressed=true]").focus(); }
    }, s.time))));
  }

  function drawHall() {
    const s = slot();
    const hall = el("div.hall" + (s ? "" : ".waiting"));
    for (const x of tables) {
      const b = TB.seatTable(x);
      const state = x.seats < st.guests ? "small" : !s ? "wait" : s.free.includes(x.id) ? "free" : "busy";
      const sel = x.id === st.table;
      const word = sel ? t("w.selected") : state === "wait" ? t("w.timeFirst") : t("w." + state);
      b.classList.add(state);
      b.disabled = state !== "free";
      b.setAttribute("aria-pressed", String(sel));
      b.setAttribute("aria-label", `${t("table", x.label)}, ${t("seats", x.seats)}. ${word}`);
      b.title = `${t("seats", x.seats)}. ${word}`;
      b.addEventListener("click", () => {
        st.table = x.id;
        TB.showErrors(form, {});
        refresh();
        hallBox.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
      });
      hall.append(b);
    }
    hallBox.replaceChildren(...[
      s ? null : el("p.muted", { style: { "margin-bottom": "12px" } }, t("w.timeFirst")), hall,
      el("div.legend", null, el("span", null, t("w.free")), el("span.busy", null, t("w.busy")), el("span.small", null, t("w.small")), el("span.sel", null, t("w.selected")))
    ].filter(Boolean));
  }

  dateInput.addEventListener("change", () => {
    if (dateInput.value >= today && dateInput.value <= last) { st.date = dateInput.value; load(); }
    else dateInput.value = st.date;
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (busy || !st.time || !st.table) return;
    busy = true; refresh();
    const d = await opts.submit({
      date: st.date, time: st.time, guests: st.guests, tableId: st.table,
      name: form.elements.name.value, phone: form.elements.phone.value, note: form.elements.note.value
    });
    busy = false;
    if (d.ok) { refresh(); return opts.done(d); }
    if (d.errors.table || d.errors.time || d.errors.date) await load(); // ինչ-որ մեկը մեզնից արագ էր
    refresh();
    TB.showErrors(form, d.errors);
  });

  TB.prefill = u => {
    if (!u) return;
    if (!form.elements.name.value) form.elements.name.value = `${u.firstName} ${u.lastName}`;
    if (!form.elements.phone.value) form.elements.phone.value = u.telephone;
  };
  form.refresh = refresh;
  load();
  autoSync();
  return form;
};
