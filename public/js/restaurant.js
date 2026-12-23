"use strict";

(async function () {
  const { el, t } = TB;
  const id = location.pathname.split("/")[2];
  const view = document.getElementById("view");
  const api = "/api/restaurants/" + encodeURIComponent(id);
  view.append(el("p.muted", { style: { padding: "40px 0" } }, t("loading")));
  const d = await TB.api("GET", api);
  if (!d.ok) {
    TB.onLang(() => {
      TB.title(t("err.notFound"));
      view.replaceChildren(el("div.empty", { style: { "margin-top": "40px" } },
        el("p", null, d.status === 404 ? t("r.notFound") : TB.err(d.errors.form)), el("a.btn", { href: "/#restaurants" }, t("r.back"))));
    });
    document.getElementById("cover").hidden = true;
    return;
  }
  const { restaurant: r, tables, reviews, today } = d;
  document.getElementById("cover").append(el("img", { src: r.image, alt: "" }));

  const info = el("div"), reviewBox = el("section.reviews");
  const booker = TB.booker({
    restaurant: r, tables, today, start: Object.fromEntries(new URLSearchParams(location.search)),
    load: date => TB.api("GET", `${api}/availability?date=${date}`),
    submit: payload => TB.api("POST", `${api}/bookings`, payload),
    done: x => {
      try { sessionStorage.setItem("tb-fresh", x.token); } catch (e) {}
      location.href = "/booking/" + x.token;
    }
  });
  view.replaceChildren(info,
    el("section.panel", { id: "book" }, el("h2", { "data-t": "r.book", style: { "margin-bottom": "26px" } }, t("r.book")), booker), reviewBox);
  TB.me.then(u => TB.prefill && TB.prefill(u));

  TB.onLang(() => {
    TB.title(TB.pick(r.name));
    const fact = (k, v) => el("div", null, el("dt", null, t(k)), el("dd", null, v));
    info.replaceChildren(el("div.place", null,
      el("div", null,
        el("a", { href: "/#restaurants" }, "← " + t("r.back")),
        el("h1", null, TB.pick(r.name)),
        el("div.card-tags", null, `${t("cuisine." + r.cuisine)}, ${t("district." + r.district)}`,
          r.reviewCount ? el("span", null, TB.stars(r.rating), ` ${r.rating.toFixed(1)} (${t("r.reviewCount", r.reviewCount)})`) : null),
        el("p.desc", null, TB.pick(r.desc)),
        r.demo ? el("p.hint", null, t("r.demoNote")) : null),
      el("dl.facts", null,
        fact("r.hours", `${r.opens}–${r.closes}`), fact("r.address", r.address),
        r.phone ? fact("f.phone", el("a", { href: "tel:" + r.phone.replace(/[^+\d]/g, "") }, r.phone)) : null,
        fact("r.price", el("span", null, TB.price(r.price), " ", t("price." + r.price))),
        fact("r.visit", t("r.minutes", r.duration)))));
    reviewBox.replaceChildren(el("h2", null, t("r.reviews")),
      reviews.length
        ? el("ul.review-list", null, reviews.map(v => el("li", null,
          el("div.card-top", { style: { "margin-top": "0" } }, el("strong", null, v.author), TB.stars(v.rating)),
          el("span.muted", null, TB.fmtDate(v.date, true)), el("p", null, v.text))))
        : el("p.muted", { style: { "margin-top": "12px" } }, t("r.noReviews")));
    if (booker.refresh) booker.refresh();
  });
})();
