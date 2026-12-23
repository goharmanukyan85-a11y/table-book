-- Ադմինի դեր, ռեստորաններ, սրահի սեղաններ, ամրագրումներ, կարծիքներ, հաղորդագրություններ, սեսիաներ
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin'));

CREATE TABLE restaurants (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name_hy     TEXT NOT NULL,
  name_ru     TEXT NOT NULL DEFAULT '',
  name_en     TEXT NOT NULL DEFAULT '',
  desc_hy     TEXT NOT NULL,
  desc_ru     TEXT NOT NULL DEFAULT '',
  desc_en     TEXT NOT NULL DEFAULT '',
  cuisine     TEXT NOT NULL,
  district    TEXT NOT NULL,
  address     TEXT NOT NULL,
  phone       TEXT NOT NULL DEFAULT '',
  price       INTEGER NOT NULL CHECK (price BETWEEN 1 AND 3),
  opens       INTEGER NOT NULL,              -- րոպեներ կեսգիշերից
  closes      INTEGER NOT NULL,
  duration    INTEGER NOT NULL DEFAULT 120,  -- մեկ այցի տևողությունը, րոպե
  image       TEXT NOT NULL DEFAULT '',      -- վերբեռնված նկարի ֆայլը (դատարկ՝ նկարազարդում)
  art         INTEGER NOT NULL DEFAULT 1,
  active      INTEGER NOT NULL DEFAULT 1,
  is_demo     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (opens < closes)
);

CREATE TABLE tables (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  label         TEXT NOT NULL,
  seats         INTEGER NOT NULL CHECK (seats BETWEEN 1 AND 20),
  shape         TEXT NOT NULL CHECK (shape IN ('round','square')),
  x             REAL NOT NULL,               -- դիրքը սրահում, 0-100 %
  y             REAL NOT NULL,
  active        INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_tables_restaurant ON tables(restaurant_id);

CREATE TABLE bookings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  token         TEXT NOT NULL UNIQUE,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  table_id      INTEGER NOT NULL REFERENCES tables(id),
  user_id       INTEGER REFERENCES users(id),
  guest_name    TEXT NOT NULL,
  guest_phone   TEXT NOT NULL,
  note          TEXT NOT NULL DEFAULT '',
  guests        INTEGER NOT NULL,
  date          TEXT NOT NULL,               -- YYYY-MM-DD, Երևանի ժամանակով
  start_min     INTEGER NOT NULL,
  end_min       INTEGER NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('pending','confirmed','declined','cancelled')),
  created_by    TEXT NOT NULL CHECK (created_by IN ('guest','admin')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_bookings_day ON bookings(restaurant_id, date);
CREATE INDEX idx_bookings_table ON bookings(table_id, date);
CREATE INDEX idx_bookings_user ON bookings(user_id);

CREATE TABLE reviews (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id    INTEGER NOT NULL UNIQUE REFERENCES bookings(id),
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  author        TEXT NOT NULL,
  rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text          TEXT NOT NULL,
  hidden        INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_reviews_restaurant ON reviews(restaurant_id);

CREATE TABLE messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  text       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  sid     TEXT PRIMARY KEY,
  data    TEXT NOT NULL,
  expires INTEGER NOT NULL
);
