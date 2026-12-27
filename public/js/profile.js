"use strict";

(async function () {
  const { el, t } = TB;
  const view = document.getElementById("view");
  const [u, d] = await Promise.all([TB.me, TB.api("GET", "/api/my/bookings")]);
  if (!u) { location.replace(TB.url("/login?next=/profile")); return; }
  TB.onLang(() => {
    TB.title(t("nav.profile"));
    const fact = (k, v) => el("div", null, el("dt", null, t(k)), el("dd", null, v));
    view.replaceChildren(
      el("div.page-head", null, el("h1", null, t("nav.profile")),
        el("button.btn.quiet", { type: "button", onclick: async () => { await TB.api("POST", "/api/logout"); location.href = TB.url("/"); } }, t("p.logout"))),
      el("div.profile", null,
        el("dl.facts", { style: { "align-self": "start" } },
          fact("f.firstName", u.firstName), fact("f.lastName", u.lastName), fact("f.email", u.email), fact("f.telephone", u.telephone)),
        el("section", null, el("h2", null, t("p.bookings")),
          !d.ok ? el("p.error", null, TB.err(Object.values(d.errors)[0]))
            : d.bookings.length ? el("ul.rows", null, d.bookings.map(b => el("li", null,
              el("div", null, el("h3", null, el("a", { href: "/booking/" + b.token }, TB.pick(b.restaurant.name)), el("span.badge." + b.status, null, t("status." + b.status))),
                el("span.muted", null, `${TB.fmtDate(b.date, true)}, ${b.time}, ${t("guests", b.guests)}, ${t("table", b.table).toLocaleLowerCase()}`)),
              b.canReview ? el("a.btn.small", { href: "/booking/" + b.token }, t("b.reviewT")) : null)))
              : el("div.empty", { style: { "margin-top": "20px" } }, el("p", null, t("p.empty")), el("a.btn", { href: "/#restaurants" }, t("p.choose"))))));
  });
})();
