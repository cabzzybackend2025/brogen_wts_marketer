const mongoose = require('mongoose');

const OtpSchema = new mongoose.Schema({
    otp: String,
    sessionNumber: { type: String, unique: true, sparse: true },
    createdAt: { type: Date, default: Date.now, expires: 300 } // OTP expires after 5 minutes
});

module.exports = mongoose.model('Otp', OtpSchema);
