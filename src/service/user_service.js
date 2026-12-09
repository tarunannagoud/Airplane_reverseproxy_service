const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { randomBytes } = require("node:crypto");
const { User, Roles, sequelize } = require("../models");

const samples = {
  customer: { name: "Sample Traveller", email: "customer@eagle-flight.example" },
  admin: { name: "Sample Administrator", email: "admin@eagle-flight.example" },
};

function sampleSignInsEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.ENABLE_SAMPLE_SIGN_INS === "true";
}

function isSample(email) {
  return Object.values(samples).some(sample => sample.email === email);
}

function requireSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Set JWT_SECRET to a random value of at least 32 characters.");
  }
  return process.env.JWT_SECRET;
}

function error(status, message) {
  return Object.assign(new Error(message), { status });
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, roles: user.Roles.map(role => role.name) };
}

async function getUser(where) {
  return User.findOne({ where, include: [{ model: Roles, through: { attributes: [] } }] });
}

async function createUser({ name, email, password }, roleName) {
  const hash = await bcrypt.hash(password, 12);
  return sequelize.transaction(async transaction => {
    const [role] = await Roles.findOrCreate({ where: { name: roleName }, transaction });
    const user = await User.create({ name, email, password: hash }, { transaction });
    await user.addRole(role, { transaction });
    return { id: user.id, name: user.name, email: user.email, roles: [roleName] };
  });
}

async function signup(input) {
  const { name, email, password } = input || {};
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
      cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || isSample(cleanEmail) ||
      typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw error(400, "Enter a name, valid email, and a password between 8 and 72 bytes.");
  }
  try {
    return await createUser({ name: name.trim(), email: cleanEmail, password }, "customer");
  } catch (failure) {
    if (failure.name === "SequelizeUniqueConstraintError") throw error(409, "An account already exists for this email.");
    throw failure;
  }
}

async function login(input) {
  const { email, password } = input || {};
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanEmail || cleanEmail.length > 254 || isSample(cleanEmail) ||
      typeof password !== "string" || Buffer.byteLength(password) > 72) {
    throw error(401, "The email or password is incorrect.");
  }
  const user = await getUser({ email: cleanEmail });
  if (!user || !await bcrypt.compare(password, user.password)) throw error(401, "The email or password is incorrect.");
  return publicUser(user);
}

async function seedSampleAccounts() {
  if (!sampleSignInsEnabled()) return;
  for (const [role, sample] of Object.entries(samples)) {
    const existing = await getUser({ email: sample.email });
    if (!existing) await createUser({ ...sample, password: randomBytes(32).toString("hex") }, role);
    else {
      const roles = publicUser(existing).roles;
      if (roles.length !== 1 || roles[0] !== role) throw new Error("A sample account already exists with unexpected roles.");
    }
  }
}

async function sampleUser(role) {
  if (!sampleSignInsEnabled() || !Object.hasOwn(samples, role)) throw error(404, "Sample sign-in is unavailable.");
  const user = await getUser({ email: samples[role].email });
  if (!user) throw error(404, "Sample account is unavailable.");
  const profile = publicUser(user);
  if (profile.roles.length !== 1 || profile.roles[0] !== role) throw error(403, "Sample account is unavailable.");
  return profile;
}

function tokenFor(user) {
  return jwt.sign({}, requireSecret(), { algorithm: "HS256", issuer: "eagle-flight", subject: String(user.id), expiresIn: "1h" });
}

async function session(token) {
  let subject;
  try {
    subject = jwt.verify(token, requireSecret(), { issuer: "eagle-flight", algorithms: ["HS256"] }).sub;
  } catch {
    return null;
  }
  if (!/^[1-9]\d*$/.test(subject || "")) return null;
  const user = await getUser({ id: Number(subject) });
  if (!user || (isSample(user.email) && !sampleSignInsEnabled())) return null;
  return publicUser(user);
}

module.exports = { signup, login, sampleUser, seedSampleAccounts, sampleSignInsEnabled, tokenFor, session, requireSecret };
