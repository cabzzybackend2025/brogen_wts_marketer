const express = require("express");
const {
    sendOtp4Login,
    logIn,
} = require("../controllers/userController.js");

const router = express.Router();

router.post("/send_otp_4_login", sendOtp4Login);

router.post("/login", logIn);
// router.get("/all", getAll);
// router.get("/:id", getOne);
// router.delete("/:id", remove);

module.exports = router;