const { sessions } = require("./whatsappService")
const { generateInvisibleSuffix, generateHash } = require("../utils/hashChnage")

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getTypingTime(text) {
    const baseDelay = 2000; // minimum 2 sec thinking time

    // slower typing speed (80–150 ms per char)
    const perChar = 80 + Math.random() * 70;

    // simulate small pauses (like thinking)
    const pauseChance = Math.random();
    const extraPause = pauseChance > 0.7 ? 1000 + Math.random() * 2000 : 0;

    const total = baseDelay + (text.length * perChar) + extraPause;

    // cap at 12 sec to avoid being too long
    return Math.min(total, 12000);
}

function getSendDelay(text) {
    const base = 3000; // 3 sec minimum delay before typing starts

    // slower reaction time
    const perChar = 40 + Math.random() * 30;

    // random idle delay (user busy, distracted, etc.)
    const randomIdle = Math.random() * 4000;

    return base + (text.length * perChar) + randomIdle;
}

function getPostSendDelay() {
    return 5000 + Math.random() * 8000; // 5-8 sec cooldown
}

async function sendTextMessage(sessionNumber, number, text) {
    const sock = sessions[sessionNumber];

    if (!sock) {
        console.error(`❌ Session "${sessionNumber}" not active.`);
        return { success: false, error: "Session not active" };
    }

    try {
        const recipient = number.includes("@")
            ? number
            : `${number}@s.whatsapp.net`;

        // ✅ Add invisible unicode to change hash
        const uniqueText = text + generateInvisibleSuffix();

        // ✅ Generate hashes
        const originalHash = generateHash(text);
        const modifiedHash = generateHash(uniqueText);

        console.log("📦 Original Hash:", originalHash);
        console.log("✨ Modified Hash:", modifiedHash);
        console.log("🧪 Hash Changed:", originalHash !== modifiedHash);
        
        console.log("👀 Opening chat...");
        await sock.sendPresenceUpdate("available", recipient);

        // ✅ Step 1: wait before doing anything
        const sendDelay = getSendDelay(uniqueText);
        console.log(`⏳ Pre-send delay: ${sendDelay}ms`);
        await delay(sendDelay);

        // ✅ Step 2: show typing presence (light usage)
        const typingTime = getTypingTime(uniqueText);
        console.log(`⌨️ Typing for ${typingTime}ms`);

        await sock.sendPresenceUpdate('composing', recipient);
        await delay(typingTime);
        await sock.sendPresenceUpdate('paused', recipient);

        // ✅ Step 3: send message
        await sock.sendMessage(recipient, { text: uniqueText });
        console.log(`✅ Message sent to ${recipient}`);

        // ✅ Step 4: cooldown after sending
        const postDelay = getPostSendDelay();
        console.log(`🧊 Post-send cooldown: ${postDelay}ms`);
        await delay(postDelay);

        return { success: true,data:{
            
        } };

    } catch (error) {
        console.error("❌ Error sending message:", error);
        return { success: false, error };
    }
}

module.exports = {
    sendTextMessage
}