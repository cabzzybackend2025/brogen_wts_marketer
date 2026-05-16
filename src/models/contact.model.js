const mongoose = require('mongoose');


const ContactSchema = new mongoose.Schema({
    phoneNumber: { type: String, unique: true, sparse: true },
    name: String,
    lid: { type: String, unique: true, sparse: true }
}, { timestamps: true });

module.exports = mongoose.model('Contact', ContactSchema);