"use strict";

(async function () {
  const { el, t } = TB;
  const token = TB.routeId();
  const api = "/api/bookings/" + encodeURIComponent(token);
  const view = document.getElementById("view");
  let fresh = false;
  try { fresh = sessionStorage.getItem("tb-fresh") === token; sessionStorage.removeItem("tb-fresh"); } catch (e) {}

  const d = await TB.api("GET", api);
  let b = d.booking;
  TB.onLang(render);

  function icon(status) {
    const mark = { pending: "M42 22v21l14 8", confirmed: "M26 43l12 12 22-25" }[status] || "M30 30l24 24M54 30L30 54";
    const box = el("div");
    box.innerHTML = `<svg viewBox="0 0 84 84" aria-hidden="true"><circle class="ring" cx="42" cy="42" r="38"/><path class="mark" d="${mark}"/></svg>`;
    return box.firstChild;
  }

  function render() {
    TB.title(t("b.doc"));
    if (!b) {
      return view.replaceChildren(el("div.empty", null,
        el("p", null, d.status === 404 ? t("b.notFound") : TB.err(d.errors.form)), el("a.btn", { href: "/#restaurants" }, t("p.choose"))));
    }
    const fact = (k, v) => el("div", null, el("dt", null, t(k)), el("dd", null, v));
    const live = b.canCancel;
    const copy = el("button.btn.quiet.small", {
      type: "button", onclick: async () => {
        try { await navigator.clipboard.writeText(location.origin + location.pathname); copy.textContent = t("b.copied"); }
        catch (e) { prompt(t("b.copy"), location.origin + location.pathname); }
      }
    }, t("b.copy"));
    view.replaceChildren(...[el("article.ticket" + (fresh ? ".fresh" : ""), null,
      el("div.ticket-head." + b.status, null, icon(b.status), el("h1", null, t(`b.${b.status}T`)), el("p", null, t("b." + b.status))),
      el("div.ticket-body", null,
        el("h2", null, b.restaurant.active ? el("a", { href: "/restaurant/" + b.restaurant.id }, TB.pick(b.restaurant.name)) : TB.pick(b.restaurant.name)),
        el("dl.facts", null,
          fact("f.date", `${TB.fmtDate(b.date, true)} (${TB.weekday(b.date)})`), fact("f.time", `${b.time}–${b.endTime}`),
          fact("f.guests", String(b.guests)), fact("b.table", b.table), fact("r.address", b.restaurant.address),
          fact("f.name", b.name)),
        live ? el("p.muted", { style: { "margin-bottom": "16px" } }, t("b.save")) : null,
        el("div.row", null, live ? (TB.demoApi ? null : copy) : el("a.btn.small", { href: "/#restaurants" }, t("p.choose")),
          live ? el("button.linkish", { type: "button", onclick: cancel }, t("b.cancel")) : null))),
    b.canReview ? reviewForm() : null,
    b.review ? el("section.panel", null, el("h2", { style: { "font-size": "1.4rem" } }, t("b.reviewed")), TB.stars(b.review.rating), el("p", null, b.review.text)) : null
    ].filter(Boolean));
  }

  async function cancel() {
    if (!await TB.confirm(t("b.cancelQ"), t("b.cancel"))) return;
    const x = await TB.api("POST", api + "/cancel");
    if (!x.ok) return TB.toast(TB.err(Object.values(x.errors)[0]), true);
    b = x.booking; fresh = true; render();
  }

  function reviewForm() {
    const stars = el("div.star-input");
    for (let n = 5; n >= 1; n--) stars.append(el("input", { type: "radio", name: "rating", id: "s" + n, value: n }), el("label", { for: "s" + n, "aria-label": t("stars", n) }, "★"));
    const form = el("form.panel.fields", {
      novalidate: true, onsubmit: async e => {
        e.preventDefault();
        const x = await TB.api("POST", api + "/review", { rating: Number(form.elements.rating.value), text: form.elements.text.value });
        if (!x.ok) return TB.showErrors(form, x.errors);
        b = x.booking; fresh = false; render();
      }
    }, el("h2", { style: { "font-size": "1.4rem" } }, t("b.reviewT")),
    el("fieldset", { style: { border: "0", padding: "0", margin: "0" } }, el("legend.label", null, t("b.rating")), stars, el("div.error", { "data-error-for": "rating", role: "alert" })),
    el("div", null, el("label", { for: "rText" }, t("b.reviewText")), el("textarea", { id: "rText", name: "text", maxlength: 500 }), el("div.error", { "data-error-for": "text", role: "alert" })),
    el("div", null, el("button.btn", null, t("b.reviewSend")), el("div.error", { "data-error-for": "form", role: "alert" })));
    return form;
  }
})();
