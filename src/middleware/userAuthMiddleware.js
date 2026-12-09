const { user_Service } = require("../service");

async function userAuthMiddleware(req, res, next) {
  const user = req.cookies.token ? await user_Service.session(req.cookies.token) : null;
  if (!user) return res.status(401).json({ success: false, message: "Sign in to continue." });
  req.user = user;
  next();
}

module.exports = userAuthMiddleware;
