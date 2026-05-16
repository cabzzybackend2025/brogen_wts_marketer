// models/Group.js
const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
    groupId: { type: String, unique: true },
    sessionNumber: String,
    isJoined: Boolean,
    data: { type: Object }, // ✅ pura raw object save hoga
}, { timestamps: true });


module.exports = mongoose.model('Group', groupSchema);