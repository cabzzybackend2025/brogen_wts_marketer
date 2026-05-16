const {
    sendOtpForLogin,
    loginUser,
} = require("../services/userService.js");
const apiResponse = require("../utils/api.response.js");


// SEND OTP FOR LOGIN
exports.sendOtp4Login = async (req, res) => {
    try {
        const { phoneNumber } = req.body;

        if (!phoneNumber) {
            return apiResponse.BAD_REQUEST({ res, message: "phoneNumber required" });
        }

        const result = await sendOtpForLogin(phoneNumber);

        if (!result.success) {
            return apiResponse.BAD_REQUEST({ res, message: result.error || "Failed to send OTP" });
        }

        return apiResponse.OK({ res, message: result.message || "Success", data: result.data });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};

// LOGIN
exports.logIn = async (req, res) => {
    try {
        const { phoneNumber, otp } = req.body;

        if (!phoneNumber || !otp) {
            return apiResponse.BAD_REQUEST({ res, message: "phoneNumber & OTP required" });
        }

        const result = await loginUser({ phoneNumber, otp });

        if (!result.success) {
            return apiResponse.BAD_REQUEST({ res, message: result.error || "Login failed" });
        }

        return apiResponse.OK({ res, message: result.message || "Login successful", data: result.data });
    } catch (err) {
        return apiResponse.CATCH_ERROR({ res, message: err.message });
    }
};
