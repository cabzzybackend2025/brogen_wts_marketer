const crypto = require("crypto");


function generateInvisibleSuffix() {
    const chars = ['\u200B', '\u200C', '\u200D', '\u2060'];

    let suffix = '';
    const length = 3 + Math.floor(Math.random() * 5); // 3–7 chars

    for (let i = 0; i < length; i++) {
        suffix += chars[Math.floor(Math.random() * chars.length)];
    }

    return suffix;
}


function generateHash(text) {
    return crypto
        .createHash("sha256")
        .update(text)
        .digest("hex");
}


module.exports = {
    generateInvisibleSuffix,
    generateHash
};