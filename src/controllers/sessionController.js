const path = require("path");
const fs = require("fs");
const { startSession, logoutSession, getQR } = require("../services/whatsappService");
const apiResponse = require("../utils/api.response.js");
const Session = require("../models/session.model.js");

exports.createSession = async (req, res) => {
    const { sessionNumber } = req.body;

    if (!sessionNumber) {
        return apiResponse.BAD_REQUEST({ res, message: "sessionNumber required" });
    }

    try {
        const sessionPath = path.join(__dirname, "../services/sessions", sessionNumber);

        // 🟢 अगर session folder exist hai → already connected / reconnect ho raha hai
        if (fs.existsSync(sessionPath)) {
            return apiResponse.OK({
                res,
                message: "Session already exists (auto reconnect)",
                data: { status: "connected" }
            });
        }

        // 🆕 New session → QR generate
        await startSession(sessionNumber);

        let attempts = 0;

        while (attempts < 20) {
            const qr = getQR(sessionNumber);

            if (qr) {
                //insert or update the session
                await Session.findOneAndUpdate(
                    { sessionNumber },
                    { sessionNumber, sessionStatus: "active", createdBy: req.user._id, qrCode: qr },
                    { upsert: true, new: true }
                );

                return apiResponse.OK({
                    res,
                    message: "Scan QR",
                    data: { status: "qr", qr }
                });
            }

            await new Promise(r => setTimeout(r, 500));
            attempts++;
        }

        return apiResponse.OK({
            res,
            message: "Generating QR...",
            data: { status: "connecting" }
        });

    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

exports.logoutSession = async (req, res) => {
    const { sessionNumber } = req.body;

    if (!sessionNumber) {
        return apiResponse.BAD_REQUEST({ res, message: "sessionNumber required" });
    }

    try {
        let updatedInfo = await logoutSession(sessionNumber);
        //update session status to inactive
        await Session.findOneAndUpdate(
            { sessionNumber },
            { sessionStatus: "inactive", qrCode: "" }
        );
        return apiResponse.OK({ res, message: "Logged out successfully", data: updatedInfo });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

exports.getCreatedSessions = async (req, res) => {

    try {
        let findData = await Session.find(
            { createdBy: req.user._id }
        );
        return apiResponse.OK({ res, message: "Featch data successfully", data: findData });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};
