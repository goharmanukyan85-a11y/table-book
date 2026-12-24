"use strict";

(function () {
  const form = document.querySelector("form[data-endpoint]");
  // Մուտքից հետո վերադառնում ենք միայն մեր հայտնի էջերին
  const next = new URLSearchParams(location.search).get("next");
  const target = ["/admin", "/profile"].includes(next) ? next : "/";
  if (target !== "/") document.querySelectorAll("[data-keep-next]").forEach(a => { a.search = "?next=" + target; });
  TB.onLang(() => TB.title(document.querySelector("h1").textContent));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = form.querySelector("button");
    btn.disabled = true;
    const d = await TB.api("POST", form.dataset.endpoint, Object.fromEntries(new FormData(form)));
    if (d.ok) { location.href = target; return; }
    btn.disabled = false;
    TB.showErrors(form, d.errors);
  });
})();
