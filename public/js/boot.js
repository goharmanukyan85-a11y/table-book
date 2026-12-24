"use strict";
// Գործարկվում է <head>-ում՝ մինչև էջի նկարվելը, որ թեման և լեզուն չթարթեն
(function () {
  const root = document.documentElement;
  let theme = null, lang = null;
  try { theme = localStorage.getItem("tablebook-theme"); lang = localStorage.getItem("tablebook-lang"); } catch (e) {}
  if (theme !== "dark" && theme !== "light") theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.dataset.theme = theme;
  root.lang = ["hy", "ru", "en"].includes(lang) ? lang : "hy";
  root.classList.add("js");
})();
