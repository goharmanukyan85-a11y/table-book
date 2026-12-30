"use strict";

(function () {
  const { el, t } = TB;
  const $ = id => document.getElementById(id);
  const CUISINES = ["armenian", "georgian", "italian", "asian", "european", "seafood", "grill", "cafe", "vegetarian", "other"];
  const DISTRICTS = ["kentron", "arabkir", "ajapnyak", "avan", "davtashen", "erebuni", "kanaker", "malatia", "nor-nork", "nork-marash", "nubarashen", "shengavit", "other"];
  let list = null, failed = null, when = null;

  // ---------- Արագ որոնում ----------
  const yerevan = () => new Date().toLocaleString("sv-SE", { timeZone: "Asia/Yerevan" });
  const today = yerevan().slice(0, 10), clock = yerevan().slice(11, 16);
  $("fDate").min = today;
  $("fDate").max = TB.addDays(today, 60);
  $("fDate").value = clock < "18:30" ? today : TB.addDays(today, 1);
  for (let m = 9 * 60; m <= 23 * 60; m += 30) {
    const v = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    $("fTime").append(new Option(v, v, v === "19:00", v === "19:00"));
  }
  for (let i = 1; i <= 12; i++) $("fGuests").append(new Option(i, i, i === 4, i === 4));
  TB.setPlaces(4, true);
  $("fGuests").addEventListener("change", () => TB.setPlaces(Number($("fGuests").value)));

  $("finder").addEventListener("submit", async e => {
    e.preventDefault();
    const w = { date: $("fDate").value, time: $("fTime").value, guests: $("fGuests").value };
    if (!w.date) return $("fDate").focus();
    when = w;
    await load();
    $("restaurants").scrollIntoView();
  });

  async function load() {
    const d = await TB.api("GET", "/api/restaurants" + (when ? "?" + new URLSearchParams(when) : ""));
    failed = d.ok ? null : d.errors.form;
    if (d.ok) list = d.restaurants;
    render();
  }

  // ---------- Ֆիլտրեր և քարտեր ----------
  function fill(select, all, keys, prefix) {
    const v = select.value;
    select.replaceChildren(new Option(t(all), ""), ...keys.map(k => new Option(t(prefix + k), k)));
    select.value = v;
  }
  const norm = s => s.toLowerCase().replaceAll("և", "եւ");

  function card(r) {
    const full = r.available === false;
    const q = when ? "?" + new URLSearchParams(when) : "";
    const pic = el("div.card-pic", null, el("img", { src: r.image, alt: "", loading: "lazy" }));
    return el("article.card" + (full ? ".full" : ""), {
      onclick: () => { pic.style.viewTransitionName = "cover"; }
    }, pic,
    el("div.card-top", null, el("h3", null, el("a", { href: `/restaurant/${r.id}${q}` }, TB.pick(r.name))), TB.price(r.price)),
    el("p.card-info", null, `${t("cuisine." + r.cuisine)}, ${t("district." + r.district)}`),
    el("div.card-tags", null,
      r.reviewCount ? el("span", null, TB.stars(r.rating), " ", r.rating.toFixed(1)) : null,
      full ? el("span.badge", null, t("home.noTables")) : null,
      r.demo ? el("span.badge", null, t("home.demo")) : null));
  }

  function render() {
    const f = { q: norm($("q").value.trim()), c: $("qCuisine").value, d: $("qDistrict").value, p: $("qPrice").value };
    const dirty = Boolean(f.q || f.c || f.d || f.p || when);
    $("reset").hidden = !dirty;
    if (failed) { $("count").textContent = ""; $("cards").replaceChildren(); $("listEmpty").hidden = false; $("listEmpty").textContent = TB.err(failed); return; }
    if (!list) { $("count").textContent = t("loading"); return; }
    const shown = list.filter(r =>
      (!f.q || Object.values(r.name).some(n => norm(n).includes(f.q))) &&
      (!f.c || r.cuisine === f.c) && (!f.d || r.district === f.d) && (!f.p || String(r.price) === f.p))
      .sort((a, b) => (b.available !== false) - (a.available !== false));
    $("count").textContent = when
      ? t("home.countFree", shown.filter(r => r.available).length, `${TB.fmtDate(when.date)}, ${when.time}, ${t("guests", Number(when.guests))}`)
      : t("home.count", shown.length);
    const cards = shown.map(card);
    $("cards").replaceChildren(...cards);
    TB.reveal(cards);
    $("listEmpty").hidden = shown.length > 0;
    $("listEmpty").textContent = t(list.length ? "home.empty" : "home.none");
  }
  for (const id of ["q", "qCuisine", "qDistrict", "qPrice"]) $(id).addEventListener("input", render);
  $("reset").addEventListener("click", () => {
    for (const id of ["q", "qCuisine", "qDistrict", "qPrice"]) $(id).value = "";
    if (when) { when = null; load(); } else render();
    $("q").focus();
  });
  // Հետ վերադառնալիս հանում ենք անցման անունը, որ երկու տարր նույնը չունենան
  addEventListener("pageshow", () => document.querySelectorAll(".card-pic").forEach(p => { p.style.viewTransitionName = ""; }));

  // ---------- Կարծիքներ ----------
  TB.reviewSection({
    box: $("reviews"),
    load: async () => {
      const d = await TB.api("GET", "/api/reviews");
      if (list) load(); // քարտերի գնահատականները
      return d.ok ? d.reviews : null;
    }
  });

  // ---------- Կապ ----------
  $("contactForm").addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.target, btn = form.querySelector("button");
    btn.disabled = true;
    const d = await TB.api("POST", "/api/messages", Object.fromEntries(new FormData(form)));
    btn.disabled = false;
    TB.showErrors(form, d.errors);
    if (d.ok) { form.reset(); TB.toast(t("home.sent")); }
  });

  TB.onLang(() => {
    TB.title(t("home.doc"));
    fill($("qCuisine"), "home.allCuisines", CUISINES, "cuisine.");
    fill($("qDistrict"), "home.allDistricts", DISTRICTS, "district.");
    fill($("qPrice"), "home.anyPrice", ["1", "2", "3"], "price.");
    render();
  });
  load();
})();
