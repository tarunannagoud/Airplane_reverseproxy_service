const express = require("express");
const { user_controller } = require("../../controllers");
const router = express.Router();

router.get("/session", user_controller.sessionController);
router.post("/signup", user_controller.signUpController);
router.post("/login", user_controller.loginController);
router.post("/sample/:role", user_controller.sampleController);
router.post("/logout", user_controller.logoutController);

module.exports = router;
