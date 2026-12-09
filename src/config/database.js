const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ quiet: true });

const legacyPath = path.join(__dirname, "config.json");
const legacy = fs.existsSync(legacyPath) ? JSON.parse(fs.readFileSync(legacyPath, "utf8")) : {};

function databaseConfig(environment) {
  const saved = legacy[environment] || {};
  return {
    ...saved,
    dialect: "mysql",
    host: process.env.DB_HOST ?? saved.host ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? saved.port ?? 3306),
    database: process.env.DB_NAME ?? saved.database,
    username: process.env.DB_USER ?? saved.username,
    password: process.env.DB_PASSWORD ?? saved.password,
    logging: false,
  };
}

module.exports = {
  development: databaseConfig("development"),
  test: databaseConfig("test"),
  production: databaseConfig("production"),
};
