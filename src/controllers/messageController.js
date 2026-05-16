// const { sendTextMessage } = require("../services/whatsappService");
const { sendTextMessage } = require("../services/messageSendService");
const apiResponse = require("../utils/api.response.js");

exports.sendMessage = async (req, res) => {
    const { sessionNumber, number, message } = req.body;

    if (!sessionNumber || !number || !message) {
        return apiResponse.BAD_REQUEST({ res, message: "sessionNumber, number, and message are required" });
    }

    try {
        const result = await sendTextMessage(sessionNumber, number, message);
        return apiResponse.OK({ res, message: "Message sent", data: result });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};