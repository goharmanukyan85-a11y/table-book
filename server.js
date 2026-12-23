"use strict";

require("dotenv").config({ quiet: true });
const path = require("path");
const createApp = require("./server/app");

if (!process.env.SESSION_SECRET) {
  console.error("SESSION_SECRET-ը բացակայում է։ Պատճենեք .env.example-ը որպես .env և լրացրեք SESSION_SECRET-ը։");
  process.exit(1);
}

const { app, db } = createApp({
  dataDir: process.env.DATA_DIR || path.join(__dirname, "data"),
  secret: process.env.SESSION_SECRET,
  production: process.env.NODE_ENV === "production"
});

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, err => {
  if (err) { console.error(`Չհաջողվեց բացել ${port} պորտը:`, err.message); process.exit(1); }
  console.log(`TableBook-ը աշխատում է՝ http://localhost:${port}`);
});

// Հոսթինգը կանգնեցնելիս ավարտում ենք ընթացիկ հարցումները և փակում բազան
for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    server.close(() => { db.close(); process.exit(0); });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
