const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { randomBytes } = require("node:crypto");

process.env.NODE_ENV = "test";
process.env.DB_NAME = "eagle_config_test";
process.env.DB_USER = "test_user";

test("the CLI and runtime load this repository's database configuration", () => {
  const cli = require("../.sequelizerc");
  assert.equal(require(cli.config).test.database, "eagle_config_test");
  assert.equal(require("../src/models").sequelize.config.username, "test_user");
  assert.ok(fs.readdirSync(cli["migrations-path"]).some(file => file.endsWith(".js")));
  assert.equal(path.dirname(cli.config), path.resolve(__dirname, "../src/config"));
});

test("a signed session loads the account identified by the token", async t => {
  process.env.JWT_SECRET = randomBytes(32).toString("hex");
  const { User } = require("../src/models");
  const { session, tokenFor } = require("../src/service/user_service");
  t.mock.method(User, "findOne", async ({ where }) => {
    assert.equal(where.id, 7);
    return { id: 7, name: "Test", email: "test@example.com", Roles: [{ name: "customer" }] };
  });
  assert.deepEqual((await session(tokenFor({ id: 7 }))).roles, ["customer"]);
  assert.equal(await session("invalid"), null);
});

test("production disables sample accounts even when the development flag is enabled", () => {
  const { sampleSignInsEnabled } = require("../src/service/user_service");
  process.env.NODE_ENV = "production";
  process.env.ENABLE_SAMPLE_SIGN_INS = "true";
  try {
    assert.equal(sampleSignInsEnabled(), false);
  } finally {
    process.env.NODE_ENV = "test";
    delete process.env.ENABLE_SAMPLE_SIGN_INS;
  }
});
