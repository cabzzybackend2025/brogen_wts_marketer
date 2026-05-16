const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: String,
    description: String,
    phoneNumber: { type: String, unique: true, sparse: true },
    isDeleted: { type: Boolean, default: false },
    x_auth_token: String,
    roleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);