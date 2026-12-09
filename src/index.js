const express = require("express");
const { resolve } = require("node:path");
const cookieParser = require("cookie-parser");
const { createProxyMiddleware } = require("http-proxy-middleware");
const { server_port } = require("./config/server_config");
const { flight_service, booking_service } = require("./config/microservices_config");
const { userAuthMiddleware } = require("./middleware");
const { user_Service } = require("./service");
const apiRouter = require("./routes");

const app = express();
app.disable("x-powered-by");
user_Service.requireSecret();
if (!process.env.SERVICE_KEY || process.env.SERVICE_KEY.length < 32) {
  throw new Error("Set SERVICE_KEY to the same random value of at least 32 characters for all backend services.");
}

app.use(cookieParser(), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  const origin = req.get("origin");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      (req.get("sec-fetch-site") === "cross-site" ||
       (origin && origin !== process.env.FRONTEND_ORIGIN &&
        !["http://" + req.get("host"), "https://" + req.get("host")].includes(origin)))) {
    return res.status(403).json({ success: false, message: "The request must come from Eagle Flight." });
  }
  next();
});

function proxy(target) {
  return createProxyMiddleware({
    target, changeOrigin: true, proxyTimeout: 10000,
    on: {
      error(error, req, res) {
        if (!res.headersSent) res.status(502).json({ success: false, message: "A backend service is unavailable. Try again." });
      },
    },
  });
}

function internalHeaders(req, res, next) {
  delete req.headers.cookie;
  delete req.headers["x-eagle-user-id"];
  req.headers["x-eagle-service-key"] = process.env.SERVICE_KEY;
  if (req.user) req.headers["x-eagle-user-id"] = String(req.user.id);
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user.roles.includes("admin")) {
    return res.status(403).json({ success: false, message: "Administrator access is required." });
  }
  next();
}

const publicSearch = /^\/api\/v1\/(?:flight(?:\/[1-9]\d*)?|airport)\/?$/;
const adminSearch = /^\/api\/v1\/(?:flight(?:\/create|\/[1-9]\d*)?|airport(?:\/create|\/[1-9]\d*)?|reference|airplane\/(?:create|find|delete))\/?$/;
const customerBooking = /^\/api\/v1\/(?:booking|payment\/[1-9]\d*|ping)\/?$/;

app.use("/flights", (req, res, next) => {
  if (req.method === "GET" && publicSearch.test(req.path)) return next();
  if (!adminSearch.test(req.path)) return res.status(404).json({ success: false, message: "Route not found." });
  return userAuthMiddleware(req, res, error => error ? next(error) : requireAdmin(req, res, next)).catch(next);
}, internalHeaders, proxy(flight_service || "http://127.0.0.1:3000"));

app.use("/booking", (req, res, next) => {
  if (!customerBooking.test(req.path)) return res.status(404).json({ success: false, message: "Route not found." });
  next();
}, userAuthMiddleware, (req, res, next) => {
  if (!req.user.roles.includes("customer")) return res.status(403).json({ success: false, message: "Customer access is required." });
  next();
}, internalHeaders, proxy(booking_service || "http://127.0.0.1:4000"));

// Proxied request streams must reach their services before any body parser consumes them.
app.use("/api", express.json({ limit: "16kb" }), apiRouter);

if (process.env.FRONTEND_DIST) {
  app.use(express.static(resolve(process.env.FRONTEND_DIST)));
}

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found." }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  if (status >= 500) console.error("Gateway request failed", error.name);
  res.status(status).json({ success: false, message: status < 500 ? error.message : "The gateway could not complete the request." });
});

async function start() {
  await user_Service.seedSampleAccounts();
  // Sample sign-ins stay loopback-only, even if a broader host was configured.
  const host = user_Service.sampleSignInsEnabled() ? "127.0.0.1" : process.env.HOST || "127.0.0.1";
  const server = app.listen(server_port || 3001, host, () => console.log("Gateway listening on " + server.address().port));
}

start().catch(error => {
  console.error("Gateway startup failed:", error.name, error.original?.code || "");
  process.exitCode = 1;
});
