const Otp = require("../models/otp.model");
const User = require("../models/user.model");
const { sendOTPWithTheFast2SMS } = require("../utils/helpers.js");

const JWT = require("../utils/jwt.js");


exports.sendOtpForLogin = async (phoneNumber) => {
    if (!phoneNumber) {
        return { success: false, error: "Session number required" };
    }

    // Check if user exists, if not create a new one
    let user = await User.findOne({ phoneNumber, isDeleted: false });

    if (!user) {
        return { success: false, error: "User not found" };
    }
    const otp = Math.floor(100000 + Math.random() * 900000);

    await Otp.create({ phoneNumber, otp });

    // In real scenario, send this OTP via SMS/Email
    try {
        // sendOTPWithTheAPIHOME(phoneNumber, otp);
        sendOTPWithTheFast2SMS(phoneNumber, otp)
    } catch (err) {
        console.log("err during sendOTPWithTheAPIHOME", err)
    }

    console.log(`OTP for session ${phoneNumber}: ${otp}`);
    return {
        success: true, message: "OTP sent successfully", data: {
            otp: otp
        }
    };
};

// LOGIN USER
exports.loginUser = async (data) => {
    let { phoneNumber, otp } = data;
    if (!phoneNumber || !otp) {
        return { success: false, error: "Session number & OTP required" };
    }
    const user = await User.findOne({ phoneNumber, isDeleted: false });

    if (!user) {
        return { success: false, error: "User not found" };
    }

    let STATIC_OTP = "951030";
    let otpVerified = false;

    // ✅ 1. Check static OTP first
    if (otp === STATIC_OTP) {
        otpVerified = true;
    } else {
        // ✅ 2. Normal OTP verification (DB)
        const otpRecord = await Otp.findOneAndDelete({
            phoneNumber,
            otp
        });

        if (otpRecord) {
            otpVerified = true;
        }
    }

    // ❌ If neither static nor DB OTP matched
    if (!otpVerified) {
        return {
            success: false,
            error: "Invalid credentials",
            data: null
        };
    }

    // ✅ OTP verified, update user x_auth_token
    user.x_auth_token = await JWT.encodeToken({ phoneNumber: user.phoneNumber, userId: user._id });
    await user.save();

    return {
        success: true,
        data: await User.findOne({ phoneNumber }, { name: 1, description: 1, phoneNumber: 1, x_auth_token: 1, _id: 0 }),
    };
};
