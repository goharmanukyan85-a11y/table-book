"use strict";

// ---------- Թեմա (նույն localStorage բանալին, ինչ գլխավոր էջում) ----------
(function () {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem("tablebook-theme"); } catch (e) {}
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    const icon = document.getElementById("themeIcon");
    const label = document.getElementById("themeLabel");
    if (icon) icon.textContent = theme === "dark" ? "☀️" : "🌙";
    if (label) label.textContent = theme === "dark" ? "Light" : "Dark";
  }
  apply(saved || (prefersDark ? "dark" : "light"));

  const btn = document.getElementById("themeToggle");
  if (btn) btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem("tablebook-theme", next); } catch (e) {}
  });
})();

// ---------- Ֆայլից բացելու դեպքում (file:// և այլն, ոչ http/https) սերվերը հասանելի չէ ----------
// (Բացատրությունը գրված է HTML-ում և թաքցվում է <head>-ի փոքր սկրիպտով, երբ էջը բացված է սերվերից)
const OPENED_AS_FILE = !/^https?:$/.test(location.protocol);

// ---------- Սխալների տեքստեր (նույնը, ինչ սերվերում) ----------
const MSG = {
  firstName: "Գրեք ձեր անունը",
  lastName: "Գրեք ձեր ազգանունը",
  email: "Գրեք ճիշտ էլ. փոստ",
  telephone: "Գրեք ճիշտ հեռախոսահամար",
  password: "Գաղտնաբառը պետք է ունենա առնվազն 8 նիշ",
  network: "Սերվերի հետ կապ չկա։ Փորձեք կրկին"
};

// Հարմարության համար ստուգում ենք նաև էջում (իրական ստուգումը սերվերում է)
function validateRegister(v) {
  const e = {};
  if (!v.firstName.trim()) e.firstName = MSG.firstName;
  if (!v.lastName.trim()) e.lastName = MSG.lastName;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = MSG.email;
  const tel = v.telephone.trim();
  const digits = tel.replace(/\D/g, "").length;
  if (!/^\+?[\d\s-]+$/.test(tel) || digits < 8 || digits > 15) e.telephone = MSG.telephone;
  if (v.password.length < 8) e.password = MSG.password;
  return e;
}

// ---------- Գրանցման և մուտքի ձևեր ----------
const form = document.querySelector("form[data-endpoint]");
if (form) {
  const fieldNames = [...form.querySelectorAll("input[name]")].map(i => i.name);

  function showErrors(errors) {
    for (const name of fieldNames) {
      const input = form.elements[name];
      const box = form.querySelector(`[data-error-for="${name}"]`);
      const msg = errors[name] || "";
      box.textContent = msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    }
    // Առաջին սխալ ունեցող դաշտին տանում ենք ֆոկուս
    const firstBad = fieldNames.find(n => errors[n]);
    if (firstBad) form.elements[firstBad].focus();
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const values = {};
    for (const n of fieldNames) values[n] = form.elements[n].value;

    if (form.dataset.validate === "register") {
      const errors = validateRegister(values);
      showErrors(errors);
      if (Object.keys(errors).length) return;
    } else {
      showErrors({});
    }

    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(values)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { window.location.href = "/"; return; }
      showErrors(data.errors || {});
      if (data.errors && data.errors.form) form.querySelector("[data-error-for='password']").textContent = data.errors.form;
    } catch (err) {
      form.querySelector("[data-error-for='password']").textContent = MSG.network;
    } finally {
      btn.disabled = false;
    }
  });
}

// ---------- Իմ պրոֆիլը ----------
const profile = document.getElementById("profile");
if (profile && OPENED_AS_FILE) {
  document.getElementById("profileStatus").hidden = true;
} else if (profile) {
  fetch("/api/me", { credentials: "same-origin", cache: "no-store" })
    .then(r => r.json())
    .then(d => {
      if (!d.authenticated) { window.location.replace("/login"); return; }
      document.getElementById("pFirst").textContent = d.user.firstName;
      document.getElementById("pLast").textContent = d.user.lastName;
      document.getElementById("pEmail").textContent = d.user.email;
      document.getElementById("pPhone").textContent = d.user.telephone;
      document.getElementById("profileData").hidden = false;
      document.getElementById("profileStatus").hidden = true;
    })
    .catch(() => { document.getElementById("profileStatus").textContent = MSG.network; });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    try { await fetch("/api/logout", { method: "POST", credentials: "same-origin" }); } catch (e) {}
    window.location.href = "/";
  });
}
