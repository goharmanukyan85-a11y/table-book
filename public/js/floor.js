"use strict";

// Սեղանի կոճակ սրահի քարտեզի համար՝ աթոռներով։ Օգտագործում են և՛ ամրագրումը, և՛ ադմինի խմբագրիչը
TB.seatTable = table => {
  const { el } = TB;
  const long = table.shape === "square" && table.seats > 4;
  const size = 46 + table.seats * 3.4, off = size / 2 + 9;
  const chairs = [];
  for (let i = 0; i < table.seats; i++) {
    let x, y;
    if (table.shape === "round") {
      const a = (i / table.seats) * Math.PI * 2 - Math.PI / 2;
      x = Math.cos(a) * off; y = Math.sin(a) * off;
    } else {
      const top = i % 2 === 0, row = top ? Math.ceil(table.seats / 2) : Math.floor(table.seats / 2);
      const w = size * (long ? 1.45 : 1);
      x = ((Math.floor(i / 2) + .5) / row - .5) * w; y = top ? -off : off;
    }
    chairs.push(el("i", { style: { "--cx": x.toFixed(1) + "px", "--cy": y.toFixed(1) + "px" } }));
  }
  return el("button.seat-table" + (table.shape === "square" ? ".square" : "") + (long ? ".long" : ""), {
    type: "button", style: { "--seats": table.seats, "--x": table.x, "--y": table.y }
  }, chairs, el("span", null, table.label));
};
