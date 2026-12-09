const { user_Service } = require("../service");

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

function sendSession(res, user) {
  res.cookie("token", user_Service.tokenFor(user), { ...cookieOptions, maxAge: 3600000 });
  res.json({ success: true, data: user });
}

async function signUpController(req, res) {
  const user = await user_Service.signup(req.body);
  res.status(201);
  sendSession(res, user);
}

async function loginController(req, res) {
  sendSession(res, await user_Service.login(req.body));
}

async function sampleController(req, res) {
  if (!["127.0.0.1", "localhost", "[::1]"].includes(req.hostname)) {
    return res.status(404).json({ success: false, message: "Sample sign-in is unavailable." });
  }
  sendSession(res, await user_Service.sampleUser(req.params.role));
}

async function sessionController(req, res) {
  const user = req.cookies.token ? await user_Service.session(req.cookies.token) : null;
  res.json({ success: true, data: { user, sampleSignIns: user_Service.sampleSignInsEnabled() } });
}

function logoutController(req, res) {
  res.clearCookie("token", cookieOptions);
  res.json({ success: true });
}

module.exports = { signUpController, loginController, sampleController, sessionController, logoutController };
