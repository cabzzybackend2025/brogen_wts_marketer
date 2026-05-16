// index.js (top me)
const mongoose = require('mongoose');

function connectDB() {
    mongoose.connect(process.env.MONGOURI || "mongodb://127.0.0.1:27017/brogen_whatsapp_marketer")
    .then(() => console.log("✅ MongoDB connected successfully +++++++++++++++++++++++++++++++++"))
    .catch(err => console.log(err));
}


module.exports = connectDB;