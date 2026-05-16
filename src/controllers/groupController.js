const {
    sessions,
    getAllGroups,
    getFullGroupInfo,
    getGroupMetadata,
    fetchAllGroupsMetadata
} = require("../services/whatsappService");

const {
    saveGroupToDB,
    processInviteLinks,
    processGroupJoins,
    joinSingleGroup,
    fetchInviteLink
} = require("../services/groupService");

const {
    checkIsCommunity,
    checkGroupStatusByCode,
    fetchGroupDetails
} = require("../utils/checkCommunity");

const apiResponse = require("../utils/api.response.js");
exports.getGroups = async (req, res) => {
    try {
        const { sessionNumber } = req.query;

        if (!sessionNumber) {
            return apiResponse.BAD_REQUEST({ res, message: "sessionNumber required" });
        }

        const result = await getAllGroups(sessionNumber);
        return apiResponse.OK({ res, message: "Success", data: result });
    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};

exports.getGroupInfo = async (req, res) => {
    try {
        const { sessionNumber, groupId } = req.body;

        if (!sessionNumber || !groupId) {
            return apiResponse.BAD_REQUEST({ res, message: "Missing params" });
        }

        const result = await getFullGroupInfo(sessionNumber, groupId);
        return apiResponse.OK({ res, message: "Success", data: result });
    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};

exports.getGroupMetadataController = async (req, res) => {
    try {
        const { sessionNumber, groupId } = req.body;

        const result = await getGroupMetadata(sessionNumber, groupId);

        if (!result.success) {
            return apiResponse.BAD_REQUEST({ res, message: result.message || "Error fetching metadata", data: result.data });
        }

        const dbResult = await saveGroupToDB(result.data, sessionNumber);

        return apiResponse.OK({ res, message: "Success", data: dbResult.data });
    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};

exports.fetchAllGroups = async (req, res) => {
    try {
        const { sessionNumber } = req.body;
        const result = await fetchAllGroupsMetadata(sessionNumber);
        return apiResponse.OK({ res, message: "Success", data: result });
    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};

exports.startAutoJoin = async (req, res) => {
    try {
        const { sessionNumber } = req.body;

        if (!sessionNumber) {
            return apiResponse.BAD_REQUEST({ res, message: "sessionNumber is required to track joining." });
        }

        // Background mein process shuru karein taaki API request hang na ho
        // 'sock' ko aap apne session management se pass karenge
        const sock = sessions[sessionNumber];

        if (!sock) {
            return apiResponse.NOT_FOUND({ res, message: "WhatsApp session not active." });
        }

        // Start background execution
        processGroupJoins(sessionNumber, sock);

        // Map status 202 using OK, but since there's no 202 ACCEPTED in apiResponse, OK is fine
        return apiResponse.OK({ res, message: "Joining process started in background with rate-limiting.", data: { session: sessionNumber } });

    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};


exports.handleJoinRequest = async (req, res) => {
    try {
        const { sessionNumber, inviteCode } = req.body;

        if (!sessionNumber || !inviteCode) {
            return apiResponse.BAD_REQUEST({ res, message: "sessionNumber and inviteCode are required." });
        }

        const sock = sessions[sessionNumber];
        if (!sock) {
            return apiResponse.NOT_FOUND({ res, message: "Active session not found." });
        }
        const exist = await checkGroupStatusByCode(inviteCode, sock);
        // console.log("exist ========================================", exist);
        // console.log("exist joined========================================", exist.joined);
        if (exist.joined) {
            // console.log("eexist.metadata.isCommunityAnnounce========================================", exist.metadata.isCommunityAnnounce);
            if (exist.metadata.isCommunityAnnounce) {
                return apiResponse.OK({ res, message: "you already joined the community", data: { session: sessionNumber } });
            } else {
                return apiResponse.OK({ res, message: "you already joined the group", data: { session: sessionNumber } });
            }
        } else {
            // console.log("else ========================================", exist);
            const result = await joinSingleGroup(sock, inviteCode);

            if (result.success) {

                if (result.groupId) {
                    const res1 = await getFullGroupInfo(sessionNumber, result.groupId);
                    console.log("result=================", res1.data.isCommunityAnnounce);
                    if (res1.data.isCommunityAnnounce) {
                        return apiResponse.OK({ res, message: "Successfully joined the community", data: { groupId: result.groupId, session: sessionNumber } });
                    } else {
                        return apiResponse.OK({ res, message: "Successfully joined the group", data: { groupId: result.groupId, session: sessionNumber } });
                    }

                } else {
                    return apiResponse.OK({ res, message: "request sent Successfully", data: { groupId: result.groupId, session: sessionNumber } });
                }
            } else {
                return apiResponse.BAD_REQUEST({ res, message: result.message, data: { status: result.status } });
            }
        }
    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};

exports.addLinks = async (req, res) => {
    try {
        const { links, sessionNumber } = req.body;

        if (!links) {
            return apiResponse.BAD_REQUEST({ res, message: "Please provide a link or an array of links." });
        }

        const results = await processInviteLinks(links, sessionNumber);

        return apiResponse.OK({ res, message: "Processing complete", data: results });

    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message });
    }
};

exports.getInviteLink = async (req, res) => {
    try {
        const { jid, sessionNumber } = req.body;
        const sock = sessions[sessionNumber];

        if (!sock) {
            return apiResponse.NOT_FOUND({ res, message: `Session ${sessionNumber} active nahi hai.` });
        }

        if (!jid) {
            return apiResponse.BAD_REQUEST({ res, message: "Group JID is required" });
        }

        // Helper function ko call kar rahe hain
        const groupData = await fetchGroupDetails(jid, sock);

        return apiResponse.OK({ res, message: "Success", data: groupData });

    } catch (error) {
        return apiResponse.CATCH_ERROR({ res, message: error.message || "Failed to fetch group details" });
    }
};

