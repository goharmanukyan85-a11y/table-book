"use strict";

(function () {
  const form = document.querySelector("form[data-endpoint]");
  // Մուտքից հետո վերադառնում ենք միայն մեր հայտնի էջերին
  const next = new URLSearchParams(location.search).get("next");
  const target = ["/admin", "/profile"].includes(next) || /^\/restaurant\/\d+$/.test(next) ? next : "/";
  if (target !== "/") document.querySelectorAll("[data-keep-next]").forEach(a => { a.search = "?next=" + target; });
  TB.onLang(() => TB.title(document.querySelector("h1").textContent));

  // Նույն կանոնները, ինչ սերվերում (server/auth.js). վերջնական ստուգումը սերվերինն է
  function checkRegistration(v) {
    const errors = {};
    const phone = v.telephone.trim();
    const digits = phone.replace(/\D/g, "").length;
    if (!v.firstName.trim()) errors.firstName = "firstName";
    if (!v.lastName.trim()) errors.lastName = "lastName";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = "accountEmail";
    if (!/^\+?[0-9 -]+$/.test(phone) || digits < 8 || digits > 15) errors.telephone = "accountPhone";
    if (v.password.length < 8) errors.password = "password";
    return errors;
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (form.dataset.endpoint === "/api/register") {
      const errors = checkRegistration(values);
      TB.showErrors(form, errors);
      if (Object.keys(errors).length) return;
    }
    const btn = form.querySelector("button");
    btn.disabled = true;
    const d = await TB.api("POST", form.dataset.endpoint, values);
    if (d.ok) { location.href = TB.url(target); return; }
    btn.disabled = false;
    TB.showErrors(form, d.errors);
  });
})();
