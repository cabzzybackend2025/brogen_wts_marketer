const express = require("express");
const { createSession, logoutSession, getCreatedSessions } = require("../controllers/sessionController");
const { auth } = require("../utils/middleware.js");

const router = express.Router();

router.use(auth());

router.post("/create", createSession);

router.post("/logout", logoutSession);

router.get("/get_created_sessions", getCreatedSessions);

module.exports = router;