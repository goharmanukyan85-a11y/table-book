"use strict";

const { Store } = require("express-session");

// Սեսիաները պահվում են նույն SQLite բազայում, որպեսզի վերագործարկումից հետո չկորչեն
class SqliteStore extends Store {
  constructor(db) {
    super();
    this.q = {
      get: db.prepare("SELECT data FROM sessions WHERE sid = ? AND expires > ?"),
      set: db.prepare("INSERT INTO sessions (sid, data, expires) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expires = excluded.expires"),
      touch: db.prepare("UPDATE sessions SET expires = ? WHERE sid = ?"),
      del: db.prepare("DELETE FROM sessions WHERE sid = ?"),
      clean: db.prepare("DELETE FROM sessions WHERE expires <= ?")
    };
    this.timer = setInterval(() => this.q.clean.run(Date.now()), 60 * 60 * 1000);
    this.timer.unref();
  }
  expires(s) { return s.cookie && s.cookie.expires ? new Date(s.cookie.expires).getTime() : Date.now() + 864e5; }
  run(cb, fn) {
    let out;
    try { out = fn(); } catch (e) { return cb && cb(e); }
    if (cb) cb(null, out);
  }
  get(sid, cb) { this.run(cb, () => { const r = this.q.get.get(sid, Date.now()); return r ? JSON.parse(r.data) : null; }); }
  set(sid, s, cb) { this.run(cb, () => { this.q.set.run(sid, JSON.stringify(s), this.expires(s)); }); }
  touch(sid, s, cb) { this.run(cb, () => { this.q.touch.run(this.expires(s), sid); }); }
  destroy(sid, cb) { this.run(cb, () => { this.q.del.run(sid); }); }
}

module.exports = SqliteStore;
