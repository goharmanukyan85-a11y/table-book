"use strict";

// Բոլոր էջերի ընդհանուր մասը՝ վերնագիր, թեմա, լեզու, API, փոքր օգնականներ
(function () {
  const root = document.documentElement;
  const t = TB.t;

  // el("div.card", {onclick}, "տեքստ", child…) — տեքստը միշտ textContent-ով է, ոչ թե HTML
  TB.el = (spec, props, ...kids) => {
    const [tag, ...cls] = spec.split(".");
    const n = document.createElement(tag || "div");
    if (cls.length) n.className = cls.join(" ");
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "style") for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x);
      else n.setAttribute(k, v === true ? "" : k === "href" || k === "src" ? TB.url(v) : v);
    }
    n.append(...kids.flat().filter(x => x != null && x !== false));
    return n;
  };
  const el = TB.el;

  TB.api = async (method, url, body) => {
    if (TB.demoApi) return TB.demoApi(method, url, body);
    const file = body instanceof Blob;
    let res;
    try {
      res = await fetch(url, {
        method, credentials: "same-origin", cache: "no-store",
        headers: body === undefined ? {} : { "Content-Type": file ? "application/octet-stream" : "application/json" },
        body: body === undefined ? undefined : file ? body : JSON.stringify(body)
      });
    } catch (e) { return { ok: false, status: 0, errors: { form: "network" } }; }
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, errors: res.ok ? null : data.errors || { form: "server" }, ...data };
  };

  // Սխալները ցույց է տալիս դաշտերի տակ ([data-error-for]), ֆոկուսը տանում է առաջին սխալին
  TB.showErrors = (form, errors) => {
    let first = null;
    const used = new Set();
    form.querySelectorAll("[data-error-for]").forEach(box => {
      const key = box.dataset.errorFor;
      const code = errors && errors[key];
      box.textContent = code ? TB.err(code) : "";
      const input = form.elements && form.elements[key];
      if (code) { used.add(key); first = first || (input && input.focus ? input : null); }
      if (input && input.setAttribute) input.setAttribute("aria-invalid", String(Boolean(code)));
    });
    const rest = Object.keys(errors || {}).filter(k => !used.has(k));
    const box = form.querySelector("[data-error-for=form]");
    if (rest.length && box) box.textContent = TB.err(errors[rest[0]]);
    if (first) first.focus();
  };

  TB.toast = (text, bad) => {
    let box = document.querySelector(".toasts");
    if (!box) document.body.append(box = el("div.toasts", { role: "status" }));
    const n = el("div.toast" + (bad ? ".bad" : ""), null, text);
    box.append(n);
    setTimeout(() => n.remove(), 4500);
  };

  // Հաստատման պատուհան. վերադարձնում է true / false
  TB.confirm = (text, yes, no) => new Promise(done => {
    const d = el("dialog.dialog", null,
      el("form", { method: "dialog" }, el("p", null, text),
        el("div.row", null,
          el("button.btn.quiet", { value: "no" }, no || t("b.keep")),
          el("button.btn", { value: "yes" }, yes))));
    d.addEventListener("close", () => { done(d.returnValue === "yes"); d.remove(); });
    document.body.append(d);
    d.showModal();
  });

  TB.stars = n => el("span.stars", { role: "img", "aria-label": t("stars", n) }, "★".repeat(Math.round(n)), el("i", null, "★".repeat(5 - Math.round(n))));
  TB.price = p => el("span.price", { role: "img", "aria-label": t("price." + p) }, "֏".repeat(p), el("i", null, "֏".repeat(3 - p)));

  // Տարրերի հայտնվելը scroll-ի ժամանակ
  const io = "IntersectionObserver" in window && new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  TB.reveal = nodes => nodes.forEach((n, i) => {
    n.classList.add("reveal");
    n.style.setProperty("--i", i % 3);
    if (io) io.observe(n); else n.classList.add("in");
  });

  // ---------- Վերնագիր և ստորին մաս ----------
  let me = null;
  const themeIcon = "<svg viewBox='0 0 24 24' width='20' height='20' aria-hidden='true'><circle cx='12' cy='12' r='8' fill='none' stroke='currentColor' stroke-width='2'/><path d='M12 4a8 8 0 0 1 0 16z' fill='currentColor'/></svg>";
  function header() {
    const here = location.pathname;
    const link = (href, key) => el("a", { href, "aria-current": here === TB.url(href) ? "page" : null }, t(key));
    const themeBtn = el("button.icon-btn", {
      type: "button", "aria-label": t(root.dataset.theme === "dark" ? "theme.toLight" : "theme.toDark"),
      onclick: () => {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try { localStorage.setItem("tablebook-theme", root.dataset.theme); } catch (e) {}
        shell();
        document.querySelector(".icon-btn").focus();
      }
    });
    themeBtn.innerHTML = themeIcon;
    const langs = el("div.langs", { role: "group", "aria-label": t("nav.lang") },
      TB.LANGS.map(l => el("button", { type: "button", lang: l, "aria-pressed": String(l === TB.lang), onclick: () => setLang(l) }, { hy: "ՀԱՅ", ru: "РУС", en: "ENG" }[l])));
    const u = me && me.user;
    const initial = s => (Array.from(s.trim())[0] || "").toLocaleUpperCase();
    const auth = !me ? [] : u
      ? [u.role === "admin" && link("/admin", "nav.admin"),
        el("a.avatar", { href: "/profile", "aria-label": t("nav.profile"), title: t("nav.profile") }, initial(u.firstName) + initial(u.lastName))]
      : [link("/login", "nav.login"), el("a.btn.small", { href: "/register" }, t("nav.register"))];
    const menu = el("div.menu", { id: "menu" },
      el("nav", null, link("/#restaurants", "nav.restaurants"), link("/#contact", "nav.contact"), link("/about", "nav.about")),
      el("div.menu-side", null, el("time.clock"), langs, themeBtn, el("div.auth", null, auth)));
    const burger = el("button.burger", {
      type: "button", "aria-expanded": "false", "aria-controls": "menu", "aria-label": t("nav.menu"),
      onclick: () => burger.setAttribute("aria-expanded", String(menu.classList.toggle("open")))
    }, el("span"), el("span"));
    menu.addEventListener("click", e => { if (e.target.closest("a")) { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
    return [el("a.skip", { href: "#main" }, t("nav.skip")),
      el("div.bar", null, el("a.logo", { href: "/" }, "Table", el("b", null, "Book")), burger, menu)];
  }
  function tick() {
    const c = document.querySelector(".clock");
    if (c) c.textContent = new Date().toLocaleTimeString("en-GB");
  }
  function shell() {
    const open = document.querySelector(".menu.open");
    document.getElementById("top").replaceChildren(...header());
    // Լեզուն կամ թեման փոխելիս հեռախոսի ընտրացանկը մնում է բաց
    if (open) {
      document.getElementById("menu").classList.add("open");
      document.querySelector(".burger").setAttribute("aria-expanded", "true");
    }
    document.getElementById("foot").replaceChildren(el("p", null, "© 2026 TableBook. " + t("footer")), el("a", { href: "/about" }, t("nav.about")));
    tick();
  }
  function setLang(l) {
    TB.lang = root.lang = l;
    try { localStorage.setItem("tablebook-lang", l); } catch (e) {}
    shell();
    TB.applyStatic();
    document.dispatchEvent(new CustomEvent("tb:lang"));
    document.querySelector(".langs [aria-pressed=true]").focus();
  }
  TB.onLang = fn => { fn(); document.addEventListener("tb:lang", fn); };
  TB.title = s => { document.title = s.startsWith("TableBook") ? s : `${s} · TableBook`; };

  shell();
  TB.applyStatic();
  setInterval(tick, 1000);
  TB.me = TB.api("GET", "/api/me").then(d => { me = d.ok ? d : { authenticated: false }; shell(); return me.user || null; });
})();
