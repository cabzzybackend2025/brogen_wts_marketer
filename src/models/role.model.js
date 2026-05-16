const mongoose = require('mongoose');

const RoleSchema = new mongoose.Schema({
    role: {
      type: String,
      trim: true,
    },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Role', RoleSchema);