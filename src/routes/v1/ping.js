const express = require("express");
const { ping } = require("../../controllers");
const router = express.Router();

router.get("/", ping);
module.exports = router;
