const express = require("express");
const { sendMessage } = require("../controllers/messageController");
const { auth } = require("../utils/middleware.js");

const router = express.Router();

router.use(auth());

router.post("/send", sendMessage);

module.exports = router;