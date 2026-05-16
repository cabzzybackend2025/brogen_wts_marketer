const express = require("express");
const {
    createCampaign, runCampaign
} = require("../controllers/campaignController.js");
const { auth } = require("../utils/middleware.js");

const router = express.Router();

router.use(auth());

// router.get("/list", getGroups);
router.post("/create", createCampaign);

router.post("/run", runCampaign);

module.exports = router;