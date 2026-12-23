"use strict";

// Վեց հորինված ռեստորան՝ կայքը դատարկ չլինելու համար (is_demo = 1)։ Ավելացվում են միայն մեկ անգամ։
const R = [
  ["Նռան այգի", "Гранатовый сад", "Pomegranate Garden", "armenian", "kentron", 2, 660, 1380,
    "Հայկական խոհանոց ներքին բակում. տոլմա, խորոված բանջարեղեն և թոնրի հաց։ Երեկոյան բակը լուսավորվում է լապտերներով։",
    "Армянская кухня во внутреннем дворике: толма, овощи на огне и хлеб из тонира. Вечером двор освещают фонари.",
    "Armenian cooking in an inner courtyard: tolma, fire-roasted vegetables and tonir bread. Lanterns light the yard at night."],
  ["Ծիրանի ծառ", "Абрикосовое дерево", "Apricot Tree", "cafe", "arabkir", 1, 540, 1320,
    "Լուսավոր սրճարան նախաճաշի և երկար զրույցների համար. տնական թխվածք, սուրճ և ծիրանի մուրաբա։",
    "Светлое кафе для завтраков и долгих разговоров: домашняя выпечка, кофе и абрикосовое варенье.",
    "A bright café for breakfast and long talks: home baking, coffee and apricot jam."],
  ["Թիֆլիսի պատշգամբ", "Тифлисский балкон", "Tiflis Balcony", "georgian", "kentron", 2, 720, 1440,
    "Վրացական խաչապուրի և խինկալի փայտե պատշգամբով սրահում։ Հարմար է մեծ ընկերախմբերի համար։",
    "Грузинские хачапури и хинкали в зале с деревянным балконом. Удобно для больших компаний.",
    "Georgian khachapuri and khinkali in a room with a wooden balcony. Good for large groups."],
  ["Պաստա և Բազիլիկ", "Паста и Базилик", "Pasta & Basil", "italian", "davtashen", 2, 720, 1380,
    "Ամեն առավոտ պատրաստվող թարմ պաստա, փայտի վառարանի պիցցա և հանգիստ ընտանեկան սրահ։",
    "Свежая паста каждое утро, пицца из дровяной печи и спокойный семейный зал.",
    "Pasta made fresh every morning, wood-fired pizza and a calm family room."],
  ["Կապույտ իշխան", "Голубая форель", "Blue Trout", "seafood", "nork-marash", 3, 780, 1440,
    "Ձկան խոհանոց քաղաքին նայող բարձունքում. իշխան, խեցգետին և սեզոնային աղցաններ։",
    "Рыбная кухня на холме с видом на город: форель, раки и сезонные салаты.",
    "Fish dishes on a hill above the city: trout, crayfish and seasonal salads."],
  ["Կրակ և աղ", "Огонь и соль", "Fire & Salt", "grill", "ajapnyak", 3, 840, 1440,
    "Բաց խոհանոց կրակի շուրջ. միս, բանջարեղեն և սունկ ածուխի վրա։ Լավագույն տեղերը խոհանոցի կողքին են։",
    "Открытая кухня вокруг огня: мясо, овощи и грибы на углях. Лучшие места рядом с кухней.",
    "An open kitchen built around fire: meat, vegetables and mushrooms over coals. The best seats face the kitchen."]
];
const LAYOUTS = [
  [[2, "round", 14, 22], [2, "round", 14, 52], [2, "round", 14, 82], [4, "square", 40, 26], [4, "square", 40, 74], [6, "square", 66, 50], [8, "round", 88, 24], [4, "round", 88, 78]],
  [[2, "round", 12, 24], [2, "round", 32, 24], [2, "round", 52, 24], [2, "round", 72, 24], [4, "square", 22, 72], [4, "square", 50, 72], [6, "square", 82, 68]],
  [[4, "square", 16, 26], [4, "square", 16, 74], [10, "square", 48, 50], [2, "round", 78, 18], [2, "round", 78, 50], [2, "round", 78, 82], [4, "round", 93, 34], [4, "round", 93, 68]]
];

module.exports = function seedDemo(db) {
  const addR = db.prepare(`INSERT INTO restaurants
    (name_hy, name_ru, name_en, cuisine, district, price, opens, closes, desc_hy, desc_ru, desc_en, address, art, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
  const addT = db.prepare("INSERT INTO tables (restaurant_id, label, seats, shape, x, y) VALUES (?, ?, ?, ?, ?, ?)");
  R.forEach((r, i) => {
    const id = addR.run(...r, "Երևան (օրինակային հասցե)", i + 1).lastInsertRowid;
    LAYOUTS[i % LAYOUTS.length].forEach(([seats, shape, x, y], n) => addT.run(id, String(n + 1), seats, shape, x, y));
  });
};
