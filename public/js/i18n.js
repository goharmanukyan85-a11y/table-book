"use strict";

// Թարգմանություններ. ամեն բանալի՝ [հայերեն, ռուսերեն, անգլերեն]
const TB = window.TB = {};
(function () {
  const LANGS = ["hy", "ru", "en"];
  const ruPlural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };

  const D = {
    "nav.restaurants": ["Ռեստորաններ", "Рестораны", "Restaurants"],
    "nav.contact": ["Կապ", "Контакты", "Contact"],
    "nav.about": ["Նախագծի մասին", "О проекте", "About the project"],
    "nav.admin": ["Ադմին վահանակ", "Админ-панель", "Admin panel"],
    "nav.login": ["Մուտք", "Войти", "Log in"],
    "nav.register": ["Գրանցվել", "Регистрация", "Sign up"],
    "nav.profile": ["Իմ պրոֆիլը", "Мой профиль", "My profile"],
    "nav.menu": ["Ընտրացանկ", "Меню", "Menu"],
    "nav.lang": ["Լեզու", "Язык", "Language"],
    "nav.skip": ["Անցնել բովանդակությանը", "Перейти к содержанию", "Skip to content"],
    "theme.toDark": ["Միացնել մուգ ռեժիմը", "Включить тёмную тему", "Switch to dark mode"],
    "theme.toLight": ["Միացնել բաց ռեժիմը", "Включить светлую тему", "Switch to light mode"],
    "footer": ["Բոլոր իրավունքները պաշտպանված են։", "Все права защищены.", "All rights reserved."],

    "home.doc": ["TableBook. Սեղանների ամրագրում Երևանում", "TableBook. Бронирование столиков в Ереване", "TableBook. Table booking in Yerevan"],
    "home.title": ["Ձեր սեղանն արդեն գցված է", "Ваш стол уже накрыт", "Your table is already set"],
    "home.text": ["Ընտրեք ռեստորանը, ժամը և հենց այն սեղանը, որտեղ ուզում եք նստել։ Առանց զանգերի և առանց գրանցման։", "Выберите ресторан, время и именно тот столик, за которым хотите сидеть. Без звонков и без регистрации.", "Pick the restaurant, the time and the exact table you want to sit at. No calls, no account needed."],
    "home.find": ["Գտնել սեղան", "Найти столик", "Find a table"],
    "home.listTitle": ["Որտե՞ղ ենք նստում", "Где сядем?", "Where shall we sit?"],
    "home.search": ["Որոնել անունով", "Поиск по названию", "Search by name"],
    "home.searchPh": ["Նռան այգի", "Гранатовый сад", "Pomegranate Garden"],
    "home.allCuisines": ["Բոլոր խոհանոցները", "Все кухни", "All cuisines"],
    "home.allDistricts": ["Բոլոր թաղամասերը", "Все районы", "All districts"],
    "home.anyPrice": ["Ցանկացած գին", "Любая цена", "Any price"],
    "home.reset": ["Մաքրել ֆիլտրերը", "Сбросить фильтры", "Clear filters"],
    "home.count": [n => `${n} ռեստորան`, n => `${n} ${ruPlural(n, "ресторан", "ресторана", "ресторанов")}`, n => `${n} ${n === 1 ? "restaurant" : "restaurants"}`],
    "home.countFree": [(n, w) => `${n} ռեստորան ազատ սեղանով՝ ${w}`, (n, w) => `${n} ${ruPlural(n, "ресторан", "ресторана", "ресторанов")} со свободным столиком: ${w}`, (n, w) => `${n} ${n === 1 ? "restaurant" : "restaurants"} with a free table: ${w}`],
    "home.empty": ["Այս պայմաններով ռեստորան չգտնվեց։ Փորձեք այլ ժամ կամ մաքրեք ֆիլտրերը։", "По этим условиям ничего не нашлось. Попробуйте другое время или сбросьте фильтры.", "Nothing matches. Try another time or clear the filters."],
    "home.none": ["Ռեստորաններ դեռ չկան։", "Ресторанов пока нет.", "There are no restaurants yet."],
    "home.noTables": ["Այդ ժամին ազատ սեղան չկա", "На это время мест нет", "No tables at that time"],
    "home.demo": ["Օրինակ", "Пример", "Sample"],
    "home.contactTitle": ["Հարց ունե՞ք", "Есть вопрос?", "Got a question?"],
    "home.contactText": ["Գրեք մեզ, և կպատասխանենք ձեր էլ. փոստին։ Եթե ցանկանում եք ավելացնել ձեր ռեստորանը, նույնպես գրեք այստեղ։", "Напишите нам, и мы ответим на вашу почту. Хотите добавить свой ресторан? Пишите сюда же.", "Write to us and we'll reply by email. Want to add your restaurant? Use the same form."],
    "home.sent": ["Հաղորդագրությունն ուղարկված է։ Շնորհակալություն։", "Сообщение отправлено. Спасибо!", "Message sent. Thank you!"],

    "f.name": ["Անուն", "Имя", "Name"],
    "f.phone": ["Հեռախոս", "Телефон", "Phone"],
    "f.email": ["Էլ. փոստ", "Эл. почта", "Email"],
    "f.message": ["Հաղորդագրություն", "Сообщение", "Message"],
    "f.date": ["Ամսաթիվ", "Дата", "Date"],
    "f.time": ["Ժամ", "Время", "Time"],
    "f.guests": ["Հյուրեր", "Гости", "Guests"],
    "f.note": ["Նշում ռեստորանին (ոչ պարտադիր)", "Комментарий ресторану (необязательно)", "Note for the restaurant (optional)"],
    "f.send": ["Ուղարկել", "Отправить", "Send"],
    "f.firstName": ["Անուն", "Имя", "First name"],
    "f.lastName": ["Ազգանուն", "Фамилия", "Last name"],
    "f.telephone": ["Հեռախոսահամար", "Номер телефона", "Phone number"],
    "f.password": ["Գաղտնաբառ", "Пароль", "Password"],
    "f.passwordHint": ["Առնվազն 8 նիշ", "Не менее 8 символов", "At least 8 characters"],
    "guests": [n => `${n} հյուր`, n => `${n} ${ruPlural(n, "гость", "гостя", "гостей")}`, n => `${n} ${n === 1 ? "guest" : "guests"}`],
    "seats": [n => `${n} տեղ`, n => `${n} ${ruPlural(n, "место", "места", "мест")}`, n => `${n} ${n === 1 ? "seat" : "seats"}`],
    "table": [l => `Սեղան ${l}`, l => `Столик ${l}`, l => `Table ${l}`],
    "loading": ["Բեռնվում է…", "Загрузка…", "Loading…"],

    "r.back": ["Բոլոր ռեստորանները", "Все рестораны", "All restaurants"],
    "r.hours": ["Ժամեր", "Часы", "Hours"],
    "r.address": ["Հասցե", "Адрес", "Address"],
    "r.price": ["Գներ", "Цены", "Prices"],
    "r.visit": ["Սեղանը ձերն է", "Столик ваш на", "Table is yours for"],
    "r.minutes": [m => m % 60 ? `${Math.floor(m / 60) ? Math.floor(m / 60) + " ժ " : ""}${m % 60} րոպե` : `${m / 60} ժամ`, m => m % 60 ? `${Math.floor(m / 60) ? Math.floor(m / 60) + " ч " : ""}${m % 60} мин` : `${m / 60} ч`, m => m % 60 ? `${Math.floor(m / 60) ? Math.floor(m / 60) + " h " : ""}${m % 60} min` : `${m / 60} h`],
    "r.book": ["Ամրագրել սեղան", "Забронировать столик", "Book a table"],
    "r.reviews": ["Կարծիքներ", "Отзывы", "Reviews"],
    "r.reviewCount": [n => `${n} կարծիք`, n => `${n} ${ruPlural(n, "отзыв", "отзыва", "отзывов")}`, n => `${n} ${n === 1 ? "review" : "reviews"}`],
    "r.noReviews": ["Դեռ կարծիքներ չկան։", "Отзывов пока нет.", "No reviews yet."],
    "r.reviewLogin": ["Կարծիք կարող են թողնել սեղան ամրագրած հյուրերը։ Մուտք գործեք կամ բացեք ձեր ամրագրման էջը։", "Отзыв могут оставить гости, забронировавшие столик. Войдите или откройте страницу своей брони.", "Guests who booked a table can leave a review. Log in or open your booking page."],
    "r.reviewBook": ["Կարծիք թողնելու համար նախ սեղան ամրագրեք։", "Чтобы оставить отзыв, сначала забронируйте столик.", "Book a table first to leave a review."],
    "r.reviewFor": [d => `Ձեր ամրագրումը՝ ${d}`, d => `Ваша бронь: ${d}`, d => `Your booking: ${d}`],
    "r.reviewWhich": ["Ո՞ր ամրագրման մասին է", "О какой брони отзыв?", "Which booking is it about?"],
    "r.reviewSent": ["Կարծիքը հրապարակված է", "Отзыв опубликован", "Review published"],
    "r.demoNote": ["Սա հորինված օրինակ է։ Իրական ռեստորան չկա։", "Это вымышленный пример, такого ресторана нет.", "This is a made-up sample, not a real restaurant."],
    "r.notFound": ["Այս ռեստորանը չի գտնվել կամ այլևս հասանելի չէ։", "Ресторан не найден или больше недоступен.", "This restaurant was not found or is no longer available."],
    "stars": [n => `${n} աստղ 5-ից`, n => `${n} из 5`, n => `${n} out of 5`],

    "w.pickTime": ["Ընտրեք ժամը", "Выберите время", "Choose a time"],
    "w.noTimes": ["Այս օրը ազատ ժամ չկա այդքան հյուրի համար։ Փորձեք այլ օր։", "В этот день нет времени для такой компании. Попробуйте другой день.", "No times left for that many guests. Try another day."],
    "w.pickTable": ["Ընտրեք սեղանը", "Выберите столик", "Choose your table"],
    "w.timeFirst": ["Նախ ընտրեք ժամը, և ազատ սեղանները կերևան։", "Сначала выберите время, и появятся свободные столики.", "Pick a time first to see which tables are free."],
    "w.noLayout": ["Այս ռեստորանը դեռ սեղաններ չունի։", "В этом ресторане пока нет столиков.", "This restaurant has no tables yet."],
    "w.free": ["Ազատ", "Свободен", "Free"],
    "w.busy": ["Զբաղված", "Занят", "Taken"],
    "w.small": ["Փոքր է ձեր խմբի համար", "Мал для вашей компании", "Too small for your group"],
    "w.selected": ["Ընտրված", "Выбран", "Selected"],
    "w.details": ["Ո՞ւմ անունով", "На чьё имя?", "Who is it for?"],
    "w.submit": ["Ամրագրել", "Забронировать", "Book"],
    "w.submitting": ["Ամրագրվում է…", "Бронируем…", "Booking…"],
    "w.chooseAll": ["Ընտրեք ժամը և սեղանը", "Выберите время и столик", "Choose a time and a table"],
    "w.otherDate": ["Այլ օր", "Другой день", "Another day"],
    "w.today": ["Այսօր", "Сегодня", "Today"],
    "w.fewer": ["Պակասեցնել հյուրերը", "Меньше гостей", "Fewer guests"],
    "w.more": ["Ավելացնել հյուրերը", "Больше гостей", "More guests"],

    "b.table": ["Սեղան", "Столик", "Table"],
    "b.doc": ["Ձեր ամրագրումը", "Ваша бронь", "Your booking"],
    "b.pendingT": ["Հայտն ուղարկված է", "Заявка отправлена", "Request sent"],
    "b.pending": ["Սեղանը պահված է ձեզ համար։ Ռեստորանը շուտով կհաստատի, վիճակը կերևա այս էջում։", "Столик придержан для вас. Ресторан скоро подтвердит бронь, статус появится на этой странице.", "The table is held for you. The restaurant will confirm soon, and the status will show on this page."],
    "b.confirmedT": ["Ձեզ սպասում են", "Вас ждут", "They're expecting you"],
    "b.confirmed": ["Ռեստորանը հաստատել է ամրագրումը։", "Ресторан подтвердил бронь.", "The restaurant has confirmed your booking."],
    "b.declinedT": ["Ռեստորանը մերժել է հայտը", "Ресторан отклонил заявку", "The restaurant declined"],
    "b.declined": ["Ցավոք, այս անգամ չստացվեց։ Ընտրեք այլ ժամ կամ այլ ռեստորան։", "К сожалению, в этот раз не получилось. Выберите другое время или ресторан.", "Sorry, it didn't work out this time. Try another time or restaurant."],
    "b.cancelledT": ["Ամրագրումը չեղարկված է", "Бронь отменена", "Booking cancelled"],
    "b.cancelled": ["Սեղանն ազատված է։", "Столик освобождён.", "The table has been released."],
    "b.save": ["Պահեք այս հղումը։ Միայն դրանով կարող եք տեսնել կամ չեղարկել ամրագրումը։", "Сохраните ссылку. Только по ней можно посмотреть или отменить бронь.", "Keep this link. It's the only way to view or cancel this booking."],
    "b.copy": ["Պատճենել հղումը", "Скопировать ссылку", "Copy link"],
    "b.copied": ["Պատճենված է", "Скопировано", "Copied"],
    "b.cancel": ["Չեղարկել ամրագրումը", "Отменить бронь", "Cancel booking"],
    "b.cancelQ": ["Չեղարկե՞լ ամրագրումը։ Սեղանը կազատվի ուրիշների համար։", "Отменить бронь? Столик станет доступен другим.", "Cancel this booking? The table will open up for others."],
    "b.keep": ["Թողնել", "Оставить", "Keep it"],
    "b.reviewT": ["Թողնել կարծիք", "Оставить отзыв", "Leave a review"],
    "b.reviewText": ["Ձեր կարծիքը", "Ваш отзыв", "Your review"],
    "b.rating": ["Գնահատական", "Оценка", "Rating"],
    "b.reviewSend": ["Հրապարակել կարծիքը", "Опубликовать отзыв", "Publish review"],
    "b.reviewed": ["Ձեր կարծիքը", "Ваш отзыв", "Your review"],
    "b.notFound": ["Այս հղումով ամրագրում չկա։ Ստուգեք՝ արդյոք հղումն ամբողջությամբ եք պատճենել։", "По этой ссылке брони нет. Проверьте, что скопировали её целиком.", "There's no booking at this link. Check that you copied all of it."],
    "status.pending": ["Սպասում է", "Ожидает", "Pending"],
    "status.confirmed": ["Հաստատված", "Подтверждена", "Confirmed"],
    "status.declined": ["Մերժված", "Отклонена", "Declined"],
    "status.cancelled": ["Չեղարկված", "Отменена", "Cancelled"],

    "auth.loginT": ["Մուտք", "Вход", "Log in"],
    "auth.registerT": ["Գրանցում", "Регистрация", "Sign up"],
    "auth.registerText": ["Հաշվով ձեր բոլոր ամրագրումները կլինեն մեկ տեղում։", "С аккаунтом все ваши брони будут в одном месте.", "An account keeps all your bookings in one place."],
    "auth.haveAccount": ["Արդեն ունե՞ք հաշիվ։", "Уже есть аккаунт?", "Already have an account?"],
    "auth.noAccount": ["Հաշիվ չունե՞ք։", "Ещё нет аккаунта?", "No account yet?"],
    "p.logout": ["Դուրս գալ", "Выйти", "Log out"],
    "p.bookings": ["Իմ ամրագրումները", "Мои брони", "My bookings"],
    "p.empty": ["Դեռ ամրագրումներ չկան։", "Броней пока нет.", "No bookings yet."],
    "p.choose": ["Ընտրել ռեստորան", "Выбрать ресторан", "Choose a restaurant"],
    "nf.title": ["Այս սեղանը դատարկ է", "За этим столиком пусто", "This table is empty"],
    "nf.text": ["Էջը չի գտնվել։", "Страница не найдена.", "We couldn't find that page."],

    "a.bookings": ["Ամրագրումներ", "Брони", "Bookings"],
    "a.new": ["Նոր ամրագրում", "Новая бронь", "New booking"],
    "a.restaurants": ["Ռեստորաններ", "Рестораны", "Restaurants"],
    "a.reviews": ["Կարծիքներ", "Отзывы", "Reviews"],
    "a.messages": ["Հաղորդագրություններ", "Сообщения", "Messages"],
    "a.sumPending": ["սպասում են պատասխանի", "ждут ответа", "waiting for an answer"],
    "a.sumToday": ["հաստատված այսօր", "подтверждено на сегодня", "confirmed today"],
    "a.sumGuests": ["հյուր այսօր", "гостей сегодня", "guests today"],
    "a.allRestaurants": ["Բոլոր ռեստորանները", "Все рестораны", "All restaurants"],
    "a.allStatuses": ["Բոլոր վիճակները", "Все статусы", "All statuses"],
    "a.status": ["Վիճակ", "Статус", "Status"],
    "a.restaurant": ["Ռեստորան", "Ресторан", "Restaurant"],
    "a.dateHint": ["Առանց ամսաթվի երևում են բոլոր առաջիկա ամրագրումները։", "Без даты показаны все предстоящие брони.", "Leave the date empty to see everything upcoming."],
    "a.noBookings": ["Այս պայմաններով ամրագրումներ չկան։", "По этим условиям броней нет.", "No bookings match."],
    "a.confirm": ["Հաստատել", "Подтвердить", "Confirm"],
    "a.decline": ["Մերժել", "Отклонить", "Decline"],
    "a.cancel": ["Չեղարկել", "Отменить", "Cancel"],
    "a.link": ["Հյուրի հղումը", "Ссылка гостя", "Guest link"],
    "a.byAdmin": ["ադմինի կողմից", "внёс админ", "added by admin"],
    "a.booked": [(n, w) => `${n}՝ ${w}։ Ամրագրումը հաստատված է։`, (n, w) => `${n}, ${w}. Бронь подтверждена.`, (n, w) => `${n}, ${w}. The booking is confirmed.`],
    "a.addRestaurant": ["Ավելացնել ռեստորան", "Добавить ресторан", "Add restaurant"],
    "a.newRestaurant": ["Նոր ռեստորան", "Новый ресторан", "New restaurant"],
    "a.edit": ["Փոփոխել", "Изменить", "Edit"],
    "a.hidden": ["Թաքցված", "Скрыт", "Hidden"],
    "a.back": ["Վերադառնալ ցանկին", "Назад к списку", "Back to the list"],
    "a.main": ["Հիմնական տվյալներ", "Основное", "Details"],
    "a.nameHy": ["Անուն հայերեն", "Название на армянском", "Name in Armenian"],
    "a.nameRu": ["Անուն ռուսերեն (ոչ պարտադիր)", "Название на русском (необязательно)", "Name in Russian (optional)"],
    "a.nameEn": ["Անուն անգլերեն (ոչ պարտադիր)", "Название на английском (необязательно)", "Name in English (optional)"],
    "a.descHy": ["Նկարագրություն հայերեն", "Описание на армянском", "Description in Armenian"],
    "a.descRu": ["Նկարագրություն ռուսերեն (ոչ պարտադիր)", "Описание на русском (необязательно)", "Description in Russian (optional)"],
    "a.descEn": ["Նկարագրություն անգլերեն (ոչ պարտադիր)", "Описание на английском (необязательно)", "Description in English (optional)"],
    "a.cuisine": ["Խոհանոց", "Кухня", "Cuisine"],
    "a.district": ["Թաղամաս", "Район", "District"],
    "a.phoneOpt": ["Հեռախոս (ոչ պարտադիր)", "Телефон (необязательно)", "Phone (optional)"],
    "a.opens": ["Բացվում է", "Открывается", "Opens"],
    "a.closes": ["Փակվում է", "Закрывается", "Closes"],
    "a.duration": ["Մեկ այցի տևողությունը", "Длительность визита", "Visit length"],
    "a.active": ["Երևում է կայքում", "Показывать на сайте", "Show on the site"],
    "a.save": ["Պահպանել", "Сохранить", "Save"],
    "a.create": ["Ստեղծել և անցնել սեղաններին", "Создать и перейти к столикам", "Create and set up tables"],
    "a.saved": ["Պահպանված է", "Сохранено", "Saved"],
    "a.photo": ["Լուսանկար", "Фото", "Photo"],
    "a.photoHint": ["JPG, PNG կամ WebP, մինչև 5 ՄԲ։ Առանց նկարի ցուցադրվում է նկարազարդում։", "JPG, PNG или WebP, до 5 МБ. Без фото показывается иллюстрация.", "JPG, PNG or WebP, up to 5 MB. Without a photo we show an illustration."],
    "a.photoPick": ["Ընտրել նկար", "Выбрать фото", "Choose photo"],
    "a.photoRemove": ["Հանել նկարը", "Убрать фото", "Remove photo"],
    "a.hall": ["Սրահի քարտեզ", "Схема зала", "Floor plan"],
    "a.hallHint": ["Քաշեք սեղանները իրենց տեղը կամ օգտագործեք սլաքները։ Փոփոխելու համար սեղմեք սեղանի վրա։", "Перетащите столики на место или двигайте стрелками. Нажмите на столик, чтобы изменить его.", "Drag tables into place or use the arrow keys. Click a table to edit it."],
    "a.addTable": ["Ավելացնել սեղան", "Добавить столик", "Add table"],
    "a.label": ["Համար", "Номер", "Number"],
    "a.seats": ["Տեղեր", "Мест", "Seats"],
    "a.shape": ["Ձև", "Форма", "Shape"],
    "a.round": ["Կլոր", "Круглый", "Round"],
    "a.square": ["Ուղղանկյուն", "Прямоугольный", "Rectangular"],
    "a.removeTable": ["Հանել սեղանը", "Убрать столик", "Remove table"],
    "a.saveHall": ["Պահպանել քարտեզը", "Сохранить схему", "Save floor plan"],
    "a.unsaved": ["Քարտեզում կան չպահպանված փոփոխություններ", "На схеме есть несохранённые изменения", "The floor plan has unsaved changes"],
    "a.leave": ["Դուրս գալ առանց պահպանելու", "Выйти без сохранения", "Leave without saving"],
    "a.stay": ["Մնալ այստեղ", "Остаться", "Stay here"],
    "a.delete": ["Ջնջել ռեստորանը", "Удалить ресторан", "Delete restaurant"],
    "a.deleteQ": [n => `Ջնջե՞լ «${n}» ռեստորանը։ Հնարավոր չի լինի վերականգնել։`, n => `Удалить «${n}»? Восстановить будет нельзя.`, n => `Delete “${n}”? This can't be undone.`],
    "a.view": ["Տեսնել կայքում", "Открыть на сайте", "View on site"],
    "a.noReviews": ["Կարծիքներ դեռ չկան։", "Отзывов пока нет.", "No reviews yet."],
    "a.noMessages": ["Հաղորդագրություններ դեռ չկան։", "Сообщений пока нет.", "No messages yet."],
    "a.hide": ["Թաքցնել", "Скрыть", "Hide"],
    "a.show": ["Ցուցադրել", "Показать", "Show"],
    "a.cancelQ": [n => `Չեղարկե՞լ ամրագրումը (${n})։`, n => `Отменить бронь (${n})?`, n => `Cancel the booking for ${n}?`],
    "a.declineQ": [n => `Մերժե՞լ հայտը (${n})։`, n => `Отклонить заявку (${n})?`, n => `Decline the request from ${n}?`],

    "cuisine.armenian": ["Հայկական", "Армянская", "Armenian"], "cuisine.georgian": ["Վրացական", "Грузинская", "Georgian"],
    "cuisine.italian": ["Իտալական", "Итальянская", "Italian"], "cuisine.asian": ["Ասիական", "Азиатская", "Asian"],
    "cuisine.european": ["Եվրոպական", "Европейская", "European"], "cuisine.seafood": ["Ձուկ և ծովամթերք", "Рыба и морепродукты", "Fish and seafood"],
    "cuisine.grill": ["Գրիլ", "Гриль", "Grill"], "cuisine.cafe": ["Սրճարան", "Кафе", "Café"],
    "cuisine.vegetarian": ["Բուսակերական", "Вегетарианская", "Vegetarian"], "cuisine.other": ["Այլ", "Другая", "Other"],
    "district.kentron": ["Կենտրոն", "Кентрон", "Kentron"], "district.arabkir": ["Արաբկիր", "Арабкир", "Arabkir"],
    "district.ajapnyak": ["Աջափնյակ", "Ачапняк", "Ajapnyak"], "district.avan": ["Ավան", "Аван", "Avan"],
    "district.davtashen": ["Դավթաշեն", "Давташен", "Davtashen"], "district.erebuni": ["Էրեբունի", "Эребуни", "Erebuni"],
    "district.kanaker": ["Քանաքեռ-Զեյթուն", "Канакер-Зейтун", "Kanaker-Zeytun"], "district.malatia": ["Մալաթիա-Սեբաստիա", "Малатия-Себастия", "Malatia-Sebastia"],
    "district.nor-nork": ["Նոր Նորք", "Нор Норк", "Nor Nork"], "district.nork-marash": ["Նորք-Մարաշ", "Норк-Мараш", "Nork-Marash"],
    "district.nubarashen": ["Նուբարաշեն", "Нубарашен", "Nubarashen"], "district.shengavit": ["Շենգավիթ", "Шенгавит", "Shengavit"],
    "district.other": ["Երևանից դուրս", "За пределами Еревана", "Outside Yerevan"],
    "price.1": ["Մատչելի", "Недорого", "Affordable"], "price.2": ["Միջին", "Средне", "Mid-range"], "price.3": ["Բարձր", "Дорого", "Upscale"],

    "err.firstName": ["Գրեք ձեր անունը", "Введите имя", "Enter your first name"],
    "err.lastName": ["Գրեք ձեր ազգանունը", "Введите фамилию", "Enter your last name"],
    "err.name": ["Գրեք անունը, առնվազն 2 տառ", "Введите имя, минимум 2 буквы", "Enter a name, at least 2 letters"],
    "err.email": ["Գրեք ճիշտ էլ. փոստ, օրինակ՝ ani@example.com", "Введите почту, например ani@example.com", "Enter an email like ani@example.com"],
    "err.phone": ["Գրեք ճիշտ հեռախոսահամար, առնվազն 8 թվանշան", "Введите номер, минимум 8 цифр", "Enter a phone number with at least 8 digits"],
    "err.accountEmail": ["Գրեք ճիշտ էլ. փոստ", "Введите правильную почту", "Enter a valid email"],
    "err.accountPhone": ["Գրեք ճիշտ հեռախոսահամար", "Введите правильный номер телефона", "Enter a valid phone number"],
    "err.password": ["Գաղտնաբառը պետք է ունենա առնվազն 8 նիշ", "Пароль должен быть не короче 8 символов", "The password needs at least 8 characters"],
    "err.passwordMax": ["Գաղտնաբառը շատ երկար է", "Пароль слишком длинный", "The password is too long"],
    "err.emailTaken": ["Այս էլ. փոստով հաշիվ արդեն կա", "Аккаунт с такой почтой уже есть", "There's already an account with this email"],
    "err.badLogin": ["Էլ. փոստը կամ գաղտնաբառը սխալ է", "Неверная почта или пароль", "The email or password is wrong"],
    "err.required": ["Լրացրեք այս դաշտը", "Заполните это поле", "Fill in this field"],
    "err.tooLong": ["Տեքստը շատ երկար է", "Текст слишком длинный", "This text is too long"],
    "err.date": ["Ընտրեք օր առաջիկա 60 օրվա ընթացքում", "Выберите день в пределах 60 дней", "Choose a day within the next 60 days"],
    "err.time": ["Այս ժամն այլևս հասանելի չէ։ Ընտրեք ուրիշը։", "Это время уже недоступно. Выберите другое.", "That time is no longer available. Choose another."],
    "err.guests": ["Ընտրեք հյուրերի քանակը", "Укажите количество гостей", "Choose the number of guests"],
    "err.table": ["Այս սեղանը չի համապատասխանում։ Ընտրեք ուրիշը։", "Этот столик не подходит. Выберите другой.", "That table doesn't fit. Choose another."],
    "err.tableTaken": ["Այս սեղանը հենց նոր զբաղեցրին։ Ընտրեք ուրիշը։", "Этот столик только что заняли. Выберите другой.", "Someone just took that table. Choose another."],
    "err.noTables": ["Այդ ժամին ազատ սեղան չկա։ Ընտրեք այլ ժամ։", "На это время столиков нет. Выберите другое.", "No tables at that time. Choose another."],
    "err.tooManyGuests": ["Այդքան հյուրի համար սեղան չկա", "Нет столика на такое количество гостей", "There's no table for that many guests"],
    "err.rating": ["Ընտրեք 1-ից 5 աստղ", "Поставьте от 1 до 5 звёзд", "Choose 1 to 5 stars"],
    "err.review": ["Գրեք կարծիքը, 5-ից 500 նիշ", "Напишите отзыв, от 5 до 500 символов", "Write 5 to 500 characters"],
    "err.message": ["Գրեք հաղորդագրությունը, առնվազն 10 նիշ", "Напишите сообщение, минимум 10 символов", "Write at least 10 characters"],
    "err.notFound": ["Չի գտնվել", "Не найдено", "Not found"],
    "err.cannotCancel": ["Այս ամրագրումն այլևս հնարավոր չէ չեղարկել", "Эту бронь уже нельзя отменить", "This booking can no longer be cancelled"],
    "err.cannotReview": ["Այս ամրագրման համար կարծիք թողնել հնարավոր չէ", "По этой брони нельзя оставить отзыв", "You can't review this booking"],
    "err.tooMany": ["Շատ փորձեր եղան։ Մի քիչ սպասեք և փորձեք կրկին։", "Слишком много попыток. Подождите немного.", "Too many attempts. Wait a little and try again."],
    "err.server": ["Սերվերի սխալ։ Փորձեք կրկին։", "Ошибка сервера. Попробуйте ещё раз.", "Server error. Try again."],
    "err.network": ["Սերվերի հետ կապ չկա։ Ստուգեք ինտերնետը և փորձեք կրկին։", "Нет связи с сервером. Проверьте интернет и попробуйте снова.", "Can't reach the server. Check your connection and try again."],
    "err.loginRequired": ["Նախ մուտք գործեք", "Сначала войдите", "Log in first"],
    "err.forbidden": ["Այս գործողությունը միայն ադմինի համար է", "Это действие доступно только админу", "Only an admin can do this"],
    "err.hasBookings": ["Այս ռեստորանն ունի ամրագրումներ, ուստի չի ջնջվում։ Փոխարենը թաքցրեք այն։", "У ресторана есть брони, удалить нельзя. Вместо этого скройте его.", "This restaurant has bookings, so it can't be deleted. Hide it instead."],
    "err.tables": ["Ստուգեք սեղանները. համարները պետք է լինեն լրացված և տարբեր", "Проверьте столики: номера должны быть заполнены и не повторяться", "Check the tables: every number must be filled in and unique"],
    "err.tableHasBookings": ["Հանված սեղաններից մեկն առաջիկա ամրագրում ունի։ Նախ չեղարկեք այն։", "У одного из убранных столиков есть предстоящая бронь. Сначала отмените её.", "One of the removed tables has an upcoming booking. Cancel it first."],
    "err.image": ["Ընտրեք JPG, PNG կամ WebP նկար", "Выберите изображение JPG, PNG или WebP", "Choose a JPG, PNG or WebP image"],
    "err.tooLarge": ["Ֆայլը շատ մեծ է", "Файл слишком большой", "The file is too large"],
    "err.badRequest": ["Հարցումը սխալ է", "Неверный запрос", "Bad request"],
    "err.duration": ["Ընտրեք տևողությունը", "Выберите длительность", "Choose a visit length"],
    "err.hours": ["Ընտրեք ժամը", "Выберите время", "Choose a time"],
    "err.hoursOrder": ["Փակման ժամը պետք է լինի բացվելուց առնվազն մեկ այց ուշ", "Закрытие должно быть позже открытия хотя бы на один визит", "Closing must be at least one visit after opening"],
    "err.statusChange": ["Վիճակն արդեն փոխվել է։ Թարմացրեք էջը։", "Статус уже изменился. Обновите страницу.", "The status has already changed. Refresh the page."]
  };

  const idx = () => LANGS.indexOf(TB.lang);
  TB.lang = document.documentElement.lang;
  TB.LANGS = LANGS;
  // Էջերի հասցեները մեկ տեղում. GitHub Pages-ի դեմոն (demo/demo.js) փոխարինում է այս երկուսը
  TB.url = path => path;
  TB.routeId = () => location.pathname.split("/")[2];
  TB.t = (key, ...args) => {
    const v = D[key] && D[key][idx()];
    return v === undefined ? key : typeof v === "function" ? v(...args) : v;
  };
  // {hy, ru, en} օբյեկտից՝ ընթացիկ լեզվով, իսկ բացակայելու դեպքում՝ հայերեն
  TB.pick = o => o[TB.lang] || o.hy;
  TB.err = code => (D["err." + code] ? TB.t("err." + code) : TB.t("err.server"));

  const MONTHS = ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"];
  const DAYS = ["կիր", "երկ", "երք", "չրք", "հնգ", "ուրբ", "շբթ"];
  const LOCALE = { ru: "ru-RU", en: "en-GB" };
  // Հայերենը կազմում ենք ձեռքով, քանի որ ոչ բոլոր բրաուզերներն ունեն hy-AM ձևաչափ
  TB.fmtDate = (iso, withYear) => {
    const d = new Date(iso + "T00:00:00");
    if (TB.lang === "hy") return `${MONTHS[d.getMonth()]} ${d.getDate()}${withYear ? ", " + d.getFullYear() : ""}`;
    return d.toLocaleDateString(LOCALE[TB.lang], { day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}) });
  };
  TB.weekday = iso => {
    const d = new Date(iso + "T00:00:00");
    return TB.lang === "hy" ? DAYS[d.getDay()] : d.toLocaleDateString(LOCALE[TB.lang], { weekday: "short" });
  };
  TB.addDays = (iso, n) => {
    const d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };

  TB.applyStatic = (root = document) => {
    root.querySelectorAll("[data-t]").forEach(n => { n.textContent = TB.t(n.dataset.t); });
    root.querySelectorAll("[data-t-ph]").forEach(n => { n.placeholder = TB.t(n.dataset.tPh); });
    root.querySelectorAll("[data-t-aria]").forEach(n => { n.setAttribute("aria-label", TB.t(n.dataset.tAria)); });
  };
})();
