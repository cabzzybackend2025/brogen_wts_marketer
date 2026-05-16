// const {
//     sessions
// } = require("../services/whatsappService");
const {
    runCampaign
} = require("../services/campaignService.js");
const { processCampaigns } = require("../services/CRONS/auto_marketing.cron.js");
const apiResponse = require("../utils/api.response.js");

exports.createCampaign = async (req, res) => {
    try {
        const { title, message, sessionNumber } = req.query;

        if (!sessionNumber) {
            return apiResponse.BAD_REQUEST({ res, message: "sessionNumber required" });
        }

        // const result = await getAllGroups(sessionNumber);
        // create camp logic here ...
        return apiResponse.OK({ res, message: "Campaign created" });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

exports.runCampaign = async (req, res) => {
    try {
        processCampaigns();
        return apiResponse.OK({ res, message: "Campaign started successfully", data: { success: true } });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};
