const express = require("express");
const {
    getGroups,
    getGroupInfo,
    getGroupMetadataController,
    fetchAllGroups,
    addLinks,
    startAutoJoin,
    handleJoinRequest,
    getInviteLink
} = require("../controllers/groupController");
const { auth } = require("../utils/middleware.js");

const router = express.Router();

router.use(auth());

router.get("/list", getGroups);
router.post("/info", getGroupInfo);
router.post("/metadata", getGroupMetadataController);
router.post("/fetch-all", fetchAllGroups);
router.post("/start-join", startAutoJoin);
router.post("/join", handleJoinRequest);
router.post("/add-links", addLinks)
router.post('/invite-link', getInviteLink);

module.exports = router;