const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
    name: String,
    description: String,
    sessionNumber: { type: String, unique: true, sparse: true },
    sessionStatus: { type: String, enum: ['active', 'inactive'], default: 'inactive' },
    qrCode: String,
    isDeleted: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Session', SessionSchema);