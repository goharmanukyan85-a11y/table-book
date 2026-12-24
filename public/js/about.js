"use strict";

(function () {
  const { el } = TB;
  const pick = a => a[TB.LANGS.indexOf(TB.lang)];
  // [պատրաստ է, հայերեն, ռուսերեն, անգլերեն]. ամեն լեզվով՝ [վերնագիր, նկարագրություն]
  const SITE = [
    [1, ["Գլխավոր էջ", "Գցված սեղանի տեսարան, որը փոխվում է հյուրերի թվի հետ, և արագ որոնում։"], ["Главная страница", "Сервированный стол, который меняется с числом гостей, и быстрый поиск."], ["Home page", "A set table that changes with the number of guests, plus quick search."]],
    [1, ["Ամսաթվի և ժամի ընտրություն", "Առաջիկա 60 օրը, 30 րոպե քայլով, ըստ ռեստորանի աշխատանքային ժամերի։"], ["Выбор даты и времени", "Ближайшие 60 дней с шагом 30 минут, по часам работы ресторана."], ["Date and time", "The next 60 days in 30-minute steps, within each restaurant's hours."]],
    [1, ["Հյուրերի քանակ", "Առաջարկվում են միայն այն սեղանները, որտեղ բոլորը կտեղավորվեն։"], ["Количество гостей", "Предлагаются только столики, где поместятся все."], ["Number of guests", "Only tables with room for everyone are offered."]],
    [1, ["Ձևի ստուգում", "Սխալները երևում են դաշտի տակ և ստուգվում են նաև սերվերում։"], ["Проверка форм", "Ошибки видны под полем и проверяются также на сервере."], ["Form checks", "Errors show under the field and are checked on the server too."]],
    [1, ["Բաց և մուգ ռեժիմ", "Ընտրությունը պահպանվում է մինչև հաջորդ այցը։"], ["Светлая и тёмная тема", "Выбор сохраняется до следующего визита."], ["Light and dark mode", "Your choice is remembered for the next visit."]],
    [1, ["Հարմարվողական դիզայն", "Համակարգիչ, պլանշետ և հեռախոս։"], ["Адаптивный дизайн", "Компьютер, планшет и телефон."], ["Responsive design", "Desktop, tablet and phone."]],
    [1, ["Ամրագրումները սերվերում", "Պահվում են տվյալների բազայում, ոչ թե բրաուզերում։"], ["Брони на сервере", "Хранятся в базе данных, а не в браузере."], ["Bookings on the server", "Stored in a database, not in the browser."]],
    [1, ["Ազատ սեղանների ստուգում", "Նույն սեղանը նույն ժամին երկու անգամ չի ամրագրվում։"], ["Проверка свободных столиков", "Один столик нельзя забронировать дважды на одно время."], ["Table availability", "The same table can't be booked twice for the same time."]],
    [1, ["Սրահի քարտեզ", "Հյուրն ընտրում է կոնկրետ սեղանը։"], ["Схема зала", "Гость выбирает конкретный столик."], ["Floor plan", "Guests choose the exact table."]],
    [1, ["Օգտատիրոջ հաշիվ", "Գրանցում, մուտք և ամրագրումների պատմություն։"], ["Личный кабинет", "Регистрация, вход и история броней."], ["User account", "Sign-up, log-in and booking history."]],
    [1, ["Ադմին վահանակ", "Ռեստորաններ, սեղաններ, ամրագրումներ, կարծիքներ և հաղորդագրություններ։"], ["Админ-панель", "Рестораны, столики, брони, отзывы и сообщения."], ["Admin panel", "Restaurants, tables, bookings, reviews and messages."]],
    [1, ["Երեք լեզու", "Հայերեն, ռուսերեն և անգլերեն։"], ["Три языка", "Армянский, русский и английский."], ["Three languages", "Armenian, Russian and English."]],
    [0, ["Email և SMS ծանուցումներ", "Հիմա հյուրը վիճակը տեսնում է իր հղումով։"], ["Уведомления по email и SMS", "Сейчас гость видит статус по своей ссылке."], ["Email and SMS notifications", "For now guests check the status with their link."]]
  ];
  const PROJECT = [
    [1, ["Սեղանի ամրագրում"], ["Бронирование столика"], ["Table booking"]],
    [1, ["Light / Dark ռեժիմ"], ["Светлая / тёмная тема"], ["Light / Dark mode"]],
    [1, ["Ռեստորանների ցանկ"], ["Список ресторанов"], ["Restaurant list"]],
    [1, ["Որոնում և ֆիլտրեր"], ["Поиск и фильтры"], ["Search and filters"]],
    [1, ["Ազատ սեղանների ցուցադրում"], ["Показ свободных столиков"], ["Free table display"]],
    [1, ["Ամրագրման չեղարկում հղումով"], ["Отмена брони по ссылке"], ["Cancellation by link"]],
    [1, ["Կարծիքներ և գնահատականներ"], ["Отзывы и оценки"], ["Reviews and ratings"]]
  ];
  const T = {
    site: ["Կայքի հնարավորությունները", "Возможности сайта", "Site features"],
    project: ["Իմ նախագծի հնարավորությունները", "Возможности моего проекта", "My project features"],
    done: ["Պատրաստ է", "Готово", "Ready"], todo: ["Դեռ չկա", "Ещё нет", "Not yet"],
    progress: [(x, y) => `Պատրաստ է ${x} հնարավորություն ${y}-ից`, (x, y) => `Готово ${x} из ${y} возможностей`, (x, y) => `${x} of ${y} features ready`]
  };
  const block = (title, list) => el("section", null, el("h2", null, pick(T[title])),
    el("p.muted", null, pick(T.progress)(list.filter(f => f[0]).length, list.length)),
    el("ul.rows", null, list.map(f => {
      const [name, desc] = pick(f.slice(1));
      return el("li", null, el("div", null, el("h3", null, name), desc ? el("span.muted", null, desc) : null),
        el("span.badge" + (f[0] ? ".done" : ".pending"), null, pick(f[0] ? T.done : T.todo)));
    })));
  TB.onLang(() => {
    TB.title(TB.t("nav.about"));
    document.getElementById("view").replaceChildren(
      el("div.page-head", null, el("h1", null, TB.t("nav.about"))),
      el("div.about-cols", null, block("site", SITE), block("project", PROJECT)));
  });
})();
