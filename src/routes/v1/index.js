const express = require("express");
const userRouter = require("./user_route");
const ping = require("./ping");
const router = express.Router();

router.use("/ping", ping);
router.use("/user", userRouter);
module.exports = router;
