const mongoose = require("mongoose");

const CampaignSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    sessionNumber: String,
    isLive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

module.exports = mongoose.model("Campaign", CampaignSchema);