const {
    default: makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    DisconnectReason,
} = require("@whiskeysockets/baileys");
// const qrcode = require("qrcode-terminal");
const qrcode = require("qrcode");
const qrStore = {}; // 🔥 store latest QR per session
const path = require("path");
const fs = require("fs");
const P = require("pino");

const group = require("../models/group.model");
const { saveGroupToDB } = require("../services/groupService")
const saveParticipantsToDB = require("../services/contactService")
const sessions = {};

async function startSession(sessionNumber) {

    // 🔥 prevent duplicate socket
    if (sessions[sessionNumber]) {
        return;
    }

    const sessionPath = path.join(__dirname, "sessions", sessionNumber);

    if (!fs.existsSync(sessionPath)) {
        fs.mkdirSync(sessionPath, { recursive: true });
    }

    const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        logger: P({ level: "silent" }),
        syncFullHistory: false
    });

    sessions[sessionNumber] = sock;

    let qrTimeout = null;

    sock.ev.on("connection.update", async (update) => {
        const { connection, qr, lastDisconnect } = update;

        // 🟡 QR RECEIVED
        if (qr) {
            console.log("📲 QR:", sessionNumber);

            const qrImage = await qrcode.toDataURL(qr);
            qrStore[sessionNumber] = qrImage;

            if (qrTimeout) clearTimeout(qrTimeout);

            qrTimeout = setTimeout(() => {
                console.log("⌛ QR expired:", sessionNumber);
                sock.ws.close();
            }, 60000);
        }

        // 🟢 CONNECTED
        if (connection === "open") {
            console.log("✅ Connected:", sessionNumber);

            delete qrStore[sessionNumber]; // 🔥 important
            if (qrTimeout) clearTimeout(qrTimeout);
        }

        // 🔴 DISCONNECTED
        if (connection === "close") {
            const statusCode = lastDisconnect?.error?.output?.statusCode;

            console.log("❌ Disconnected:", sessionNumber, statusCode);

            delete sessions[sessionNumber];

            const isLoggedOut =
                statusCode === DisconnectReason.loggedOut || statusCode === 401;

            // ❌ अगर user ने WhatsApp से remove किया
            if (isLoggedOut) {
                console.log("⚠️ Logged out, deleting session");

                if (fs.existsSync(sessionPath)) {
                    fs.rmSync(sessionPath, { recursive: true, force: true });
                }

                return;
            }

            // 🔁 auto reconnect
            setTimeout(() => startSession(sessionNumber), 5000);
        }
    });

    sock.ev.on("creds.update", saveCreds);
}

async function logoutSession(sessionNumber) {

    const sessionPath = path.join(__dirname, "./services/sessions", sessionNumber);

    const sock = sessions[sessionNumber];

    // ❌ अगर session exist ही नहीं करता
    if (!sock && !fs.existsSync(sessionPath)) {
        return {
            status: "not_found",
            message: "Session not found"
        }
    }

    // 🛑 Step 1: Proper WhatsApp logout (IMPORTANT)
    if (sock) {
        try {
            await sock.logout(); // 🔥 this triggers DisconnectReason.loggedOut
            console.log("<<===============🔥 sesstion logout successfully 🔥============>>")
        } catch (e) {
            console.log("Logout error:", e.message);
        }

        delete sessions[sessionNumber];
    }

    // 🧹 Step 2: Delete session files
    if (fs.existsSync(sessionPath)) {
        fs.rmSync(sessionPath, { recursive: true, force: true });
    }

    // 🧼 cleanup QR भी
    delete qrStore[sessionNumber];

    return {
        status: "success",
        message: "Session Logout successfully!"
    };
}

function getQR(sessionNumber) {
    return qrStore[sessionNumber] || null;
}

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

        // ✅ Step 1: wait before doing anything
        const sendDelay = getSendDelay(text);
        console.log(`⏳ Pre-send delay: ${sendDelay}ms`);
        await delay(sendDelay);

        // ✅ Step 2: show typing presence (light usage)
        const typingTime = getTypingTime(text);
        console.log(`⌨️ Typing for ${typingTime}ms`);

        await sock.sendPresenceUpdate('composing', recipient);
        await delay(typingTime);
        await sock.sendPresenceUpdate('paused', recipient);

        // ✅ Step 3: send message
        await sock.sendMessage(recipient, { text });
        console.log(`✅ Message sent to ${recipient}`);

        // ✅ Step 4: cooldown after sending
        const postDelay = getPostSendDelay();
        console.log(`🧊 Post-send cooldown: ${postDelay}ms`);
        await delay(postDelay);

        return { success: true };

    } catch (error) {
        console.error("❌ Error sending message:", error);
        return { success: false, error };
    }
}

async function getAllGroups(sessionNumber) {
    const sock = sessions[sessionNumber];

    if (!sock) {
        console.error(`❌ Session "${sessionNumber}" is not active.`);
        return { success: false, error: "Session not active" };
    }

    try {
        // Saare groups ki list fetch karein
        const groups = await sock.groupFetchAllParticipating();
        const groupList = Object.values(groups);

        // Group details ko map karke naya array banayein
        const groupInfo = groupList.map((group) => {
            // Admins count karne ke liye participants array check karein
            const admins = group.participants.filter((p) => p.admin !== null);

            return {
                name: group.subject,
                groupId: group.id,
                usersCount: group.participants.length,
                groupType: group.announce
                    ? "Announcement/Admin Only"
                    : "Public/Everyone",
                numberOfUsers: group.participants.length, // usersCount jaisa hi hai
                numberOfAdmin: admins.length,
                // owner: group.owner // Optional: Group kisne banaya
            };
        });

        // Debugging ke liye console par bhi print kar sakte hain
        console.log(`✅ Fetched ${groupInfo.length} groups for ${sessionNumber}`);

        return {
            success: true,
            total: groupInfo.length,
            data: groupInfo
        };
    } catch (error) {
        console.error("❌ Error fetching groups.:", error);
        return { success: false, error: error.message };
    }
}

async function getFullGroupInfo(sessionNumber, groupId) {
    const sock = sessions[sessionNumber];

    if (!sock) {
        console.error(`❌ Session "${sessionNumber}" is not active.`);
        return { success: false, error: "Session not active" };
    }

    try {
        const groups = await sock.groupFetchAllParticipating();

        const group = groups[groupId];

        if (!group) {
            return { success: false, error: "Group not found" };
        }

        // ✅ FULL RAW GROUP OBJECT RETURN
        return { success: true, data: group };

    } catch (error) {
        console.error("❌ Error:", error);
        return { success: false, error: error.message };
    }
}

async function getGroupMetadata(sessionNumber, groupId) {
    const sock = sessions[sessionNumber];

    if (!sock) {
        console.error(`❌ Session "${sessionNumber}" is not active.`);
        return { success: false, error: "Session not active" };
    }

    try {
        // const groups = await sock.groupFetchAllParticipating();
        const groupMetadata = await sock.groupMetadata(groupId);
        await saveParticipantsToDB(groupMetadata.participants);
        // const group = groups[groupId];
        // console.log("groupMetadata.participants ============================================",groupMetadata.participants)
        // if (!group) {
        //     return { success: false, error: "Group not found" };
        // }

        if (!groupMetadata) {
            return { success: false, error: "Group not found" };
        }
        // ✅ FULL RAW GROUP OBJECT RETURN
        return { success: true, data: groupMetadata };

    } catch (error) {
        console.error("❌ Error:", error);
        return { success: false, error: error.message };
    }
}

async function fetchAllGroupsMetadata(sessionNumber) {
    try {
        // 1. Pehle saare groups ki list lo (Baileys se)
        const sock = sessions[sessionNumber];
        if (!sock) {
            console.error(`❌ Session "${sessionNumber}" is not active.`);
            return { success: false, error: "Session not active" };
        }

        // Saare groups ki basic list fetch karein
        const allGroups = await sock.groupFetchAllParticipating();
        const groupIds = Object.keys(allGroups); // Sirf IDs nikalne ke liye

        const results = [];

        // 2. Loop chala kar har group ka metadata fetch aur save karo
        for (const id of groupIds) {
            try {
                // Metadata fetch karein
                const metadata = await sock.groupMetadata(id);
                await saveParticipantsToDB(metadata.participants);
                const dbSave = await saveGroupToDB(metadata, sessionNumber);
                results.push({ groupId: id, status: 'Saved/Updated' });
            } catch (err) {
                results.push({ groupId: id, status: 'Failed', error: err.message });
            }
        }

        return {
            success: true,
            totalGroups: groupIds.length,
            successCount: results.filter(r => r.status === 'Saved/Updated').length,
            failedCount: results.filter(r => r.status === 'Failed').length,
            details: results
        };

    } catch (err) {
        console.error("❌ Error:", err);
        return { success: false, error: err.message };
    }
}

module.exports = {
    sessions,
    startSession,
    getQR,
    logoutSession,
    sendTextMessage,
    getAllGroups,
    getFullGroupInfo,
    getGroupMetadata,
    fetchAllGroupsMetadata, 
};
