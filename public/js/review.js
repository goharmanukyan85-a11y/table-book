"use strict";

// Կարծիքի ձև՝ աստղեր և տեքստ։ Օգտագործում են ամրագրման էջը և TB.reviewSection-ը
// draft-ը պահում է գրվածը, որ լեզուն փոխելիս չկորչի։ done(booking) կանչվում է հրապարակելուց հետո
TB.reviewForm = ({ token, title, hint, draft, done }) => {
  const { el, t } = TB;
  let busy = false;
  const stars = el("div.star-input");
  for (let n = 5; n >= 1; n--) {
    stars.append(el("input", { type: "radio", name: "rating", id: "s" + n, value: n, checked: draft.rating === n }),
      el("label", { for: "s" + n, "aria-label": t("stars", n) }, "★"));
  }
  const text = el("textarea", { id: "rText", name: "text", maxlength: 500 });
  text.value = draft.text || "";
  const form = el("form.panel.fields", {
    novalidate: true,
    oninput: () => { draft.rating = Number(form.elements.rating.value); draft.text = text.value; },
    onsubmit: async e => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      const x = await TB.api("POST", `/api/bookings/${encodeURIComponent(token)}/review`, { rating: Number(form.elements.rating.value), text: text.value });
      busy = false;
      if (!x.ok) return TB.showErrors(form, x.errors);
      done(x.booking);
    }
  }, el("div", null, el(title, { style: { "font-size": "1.4rem" } }, t("b.reviewT")), hint),
  el("fieldset", { style: { border: "0", padding: "0", margin: "0" } }, el("legend.label", null, t("b.rating")), stars, el("div.error", { "data-error-for": "rating", role: "alert" })),
  el("div", null, el("label", { for: "rText" }, t("b.reviewText")), text, el("div.error", { "data-error-for": "text", role: "alert" })),
  el("div", null, el("button.btn", null, t("b.reviewSend")), el("div.error", { "data-error-for": "form", role: "alert" })));
  return form;
};

// «Կարծիքներ» բաժինը՝ ցանկ և ձև։ Գլխավոր էջում՝ բոլոր ռեստորանները, ռեստորանի էջում՝ միայն մեկը (restaurantId)
// load()-ը վերադարձնում է կարծիքների ցանկը, սխալի դեպքում՝ null
TB.reviewSection = ({ box, restaurantId, reviews = null, load }) => {
  const { el, t } = TB;
  let user, mine = [], token = null, draft = {}; // mine՝ օգտատիրոջ համապատասխան ամրագրումները

  const refreshMine = async u => {
    const d = u ? await TB.api("GET", "/api/my/bookings") : null;
    mine = d && d.ok ? d.bookings.filter(b => b.restaurant.active && (!restaurantId || b.restaurant.id === restaurantId)) : [];
  };
  const refreshList = async () => { reviews = await load() || reviews || []; };

  function write() {
    if (user === undefined) return null; // հաշիվը դեռ բեռնվում է
    const open = mine.filter(b => b.canReview);
    if (open.length) {
      const b = open.find(x => x.token === token) || open[0];
      const name = x => (restaurantId ? "" : TB.pick(x.restaurant.name) + ", ") + `${TB.fmtDate(x.date)}, ${x.time}`;
      const hint = open.length === 1 ? el("p.muted", null, t("r.reviewFor", name(b))) : el("div", { style: { "margin-top": "14px" } },
        el("label", { for: "rBooking" }, t("r.reviewWhich")),
        el("select", { id: "rBooking", onchange: e => { token = e.target.value; draw(); box.querySelector("#rBooking").focus(); } },
          open.map(x => el("option", { value: x.token, selected: x === b }, name(x)))));
      return TB.reviewForm({
        token: b.token, title: "h3", hint, draft,
        done: async () => {
          draft = {}; token = null;
          await Promise.all([refreshList(), refreshMine(user)]);
          draw();
          TB.toast(t("r.reviewSent"));
        }
      });
    }
    if (mine.some(b => b.review)) return null;
    const login = "/login" + (restaurantId ? "?next=/restaurant/" + restaurantId : "");
    return el("p.muted", null, t(user ? "r.reviewBook" : "r.reviewLogin"), " ",
      user ? el("a", { href: restaurantId ? "#book" : "#restaurants" }, t(restaurantId ? "r.book" : "p.choose")) : el("a", { href: login }, t("nav.login")));
  }

  function draw() {
    box.replaceChildren(el("h2", null, t("r.reviews")),
      !reviews ? el("p.muted", null, t("loading")) : reviews.length
        ? el("ul.review-list", null, reviews.map(v => el("li", null,
          el("div.card-top", { style: { "margin-top": "0" } }, el("strong", null, v.author), TB.stars(v.rating)),
          el("span.muted", null, v.restaurant && el("a", { href: "/restaurant/" + v.restaurant.id }, TB.pick(v.restaurant.name)), v.restaurant && ", ", TB.fmtDate(v.date, true)),
          el("p", null, v.text))))
        : el("p.muted", { style: { "margin-top": "12px" } }, t("r.noReviews")),
      el("div", { style: { "margin-top": "24px" } }, write()));
  }

  TB.onLang(draw);
  TB.me.then(async u => { await refreshMine(u); user = u; draw(); });
  if (restaurantId === undefined) refreshList().then(draw);
};
