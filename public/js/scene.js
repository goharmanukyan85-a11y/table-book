"use strict";

// Գլխավոր էջի տեսարանը՝ գցված սեղան վերևից։ Սպասքի քանակը հետևում է ընտրված հյուրերի թվին
(function () {
  const svg = document.getElementById("scene");
  if (!svg) return;
  const C = 400;
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const xy = (deg, r) => [C + r * Math.cos(deg * Math.PI / 180), C + r * Math.sin(deg * Math.PI / 180)];

  // Սփռոցի եզրի նախշ՝ կրկնվող նռան մոտիվ
  let pattern = "";
  for (let i = 0; i < 36; i++) {
    pattern += `<g transform="rotate(${i * 10} 400 400) translate(400 50)">${i % 2
      ? "<path d='M0 -9 L6 0 L0 9 L-6 0Z' fill='#f2994a'/>"
      : "<circle r='7' cy='1' fill='#b3263a'/><path d='M-4 -5 L-5 -12 L0 -8 L5 -12 L4 -5Z' fill='#b3263a'/>"}</g>`;
  }

  // Նռան հատիկներ, որոնք ցրվում են կենտրոնից
  const r = rnd(41);
  let seeds = "";
  for (let i = 0; i < 34; i++) {
    const a = r() * 360, d = 92 + r() * 74, [x, y] = xy(a, d), s = 5 + r() * 3.5;
    seeds += `<g class="seed" style="--fx:${(C - x).toFixed(0)}px;--fy:${(C - y).toFixed(0)}px;--d:${900 + i * 18}"><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${s.toFixed(1)}" ry="${(s * .72).toFixed(1)}" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 3 ? "#c22a40" : "#e04a5a"}"/><circle cx="${(x - s * .3).toFixed(1)}" cy="${(y - s * .25).toFixed(1)}" r="1.5" fill="#fff" opacity=".7"/></g>`;
  }

  // Կիսած նուռ
  let cells = "";
  const pr = rnd(7);
  for (let i = 0; i < 46; i++) {
    const a = i * 137.5, d = 5.6 * Math.sqrt(i + .5);
    const [x, y] = [d * Math.cos(a * Math.PI / 180), d * Math.sin(a * Math.PI / 180)];
    cells += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="3.9" transform="rotate(${a.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${pr() > .4 ? "#b3263a" : "#d43c50"}"/>`;
  }
  const pomegranate = `<path d="M-13 -48 L-20 -74 L-7 -62 L0 -78 L7 -62 L20 -74 L13 -48Z" fill="#9c1d30"/><circle r="53" fill="#9c1d30"/><circle r="46" fill="#ffe6c9"/>${cells}<path d="M0 -42 L0 42 M-37 -21 L37 21 M-37 21 L37 -21" stroke="#ffe6c9" stroke-width="3.5"/>`;
  const apricot = "<circle r='27' fill='#f2994a'/><path d='M-4 -26 C-16 -8 -14 12 2 27' fill='none' stroke='#d97a28' stroke-width='3'/><circle cx='11' cy='-7' r='9' fill='#f8b878'/><path d='M2 -25 C10 -46 32 -44 38 -34 C26 -22 12 -20 2 -25Z' fill='#5f7d45'/>";

  const setting = "<circle r='66' fill='#ffffff'/><circle r='66' fill='none' stroke='#ecd0b6' stroke-width='2'/><circle r='60' fill='none' stroke='#b3263a' stroke-width='3'/><circle r='43' fill='#fff8f0' stroke='#f0dcc8' stroke-width='2'/>" +
    "<g fill='#c99a5b'><rect x='-96' y='-22' width='6' height='72' rx='3'/><path d='M-103 -52 h4 v24 h4 v-24 h4 v24 h4 v-24 h4 v32 q-3 8 -10 8 q-7 0 -10 -8z'/><rect x='88' y='4' width='7' height='46' rx='3'/><path d='M88 4 V-50 Q100 -40 97 4Z'/></g>";
  const glass = "<circle r='24' fill='#ffffff' opacity='.55'/><circle r='24' fill='none' stroke='#fff' stroke-width='3'/><circle r='17' fill='#8e1c30'/><path d='M-10 -8 A13 13 0 0 1 4 -12' fill='none' stroke='#e88' stroke-width='3' stroke-linecap='round'/>";

  svg.innerHTML = `
    <g class="layer" style="--z:6"><g class="table-in">
      <circle cx="400" cy="416" r="392" fill="var(--hero-deep)"/>
      <circle cx="400" cy="400" r="388" fill="var(--cloth)"/>
      <circle cx="400" cy="400" r="328" fill="none" stroke="#b3263a" stroke-width="2.5"/>
      <circle cx="400" cy="400" r="372" fill="none" stroke="#b3263a" stroke-width="2.5"/>${pattern}</g></g>
    <g class="layer" style="--z:11" id="settings"></g>
    <g class="layer" style="--z:19">${seeds}
      <g transform="translate(400 400) rotate(-14)"><g class="drop" style="--d:650">${pomegranate}</g></g>
      <g transform="translate(486 356)"><g class="drop" style="--d:800">${apricot}</g></g>
      <g transform="translate(322 462) rotate(160) scale(.86)"><g class="drop" style="--d:880">${apricot}</g></g></g>`;

  const box = svg.querySelector("#settings");
  let shown = 0;
  TB.setPlaces = (n, first) => {
    n = Math.min(8, Math.max(1, n));
    if (n === shown) return;
    const scale = n > 6 ? .76 : n > 4 ? .9 : 1;
    let html = "";
    for (let i = 0; i < n; i++) {
      const a = 90 + 180 / Math.max(n, 2) + i * 360 / n;
      const [x, y] = xy(a, 246), [gx, gy] = xy(a + 21 * (n > 6 ? .9 : 1), 168);
      const d = first ? 350 + i * 110 : i * 45;
      html += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a - 90).toFixed(1)}) scale(${scale})"><g class="drop" style="--d:${d}">${setting}</g></g>
        <g transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)}) scale(${scale})"><g class="drop" style="--d:${d + 160}">${glass}</g></g>`;
    }
    box.innerHTML = html;
    shown = n;
  };

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(pointer: fine)").matches) {
    const hero = svg.closest(".hero");
    hero.addEventListener("pointermove", e => {
      const b = hero.getBoundingClientRect();
      svg.style.setProperty("--mx", ((e.clientX - b.left) / b.width - .5).toFixed(3) * -2);
      svg.style.setProperty("--my", ((e.clientY - b.top) / b.height - .5).toFixed(3) * -2);
    });
  }
})();
