const express = require("express");
const fs = require("fs");
const path = require("path");
const { startSession } = require("./services/whatsappService");

const SESSIONS_DIR = path.join(__dirname, "services", "sessions");

async function initSessions() {
    if (!fs.existsSync(SESSIONS_DIR)) return;

    const sessionFolders = fs.readdirSync(SESSIONS_DIR);

    for (const sessionNumber of sessionFolders) {
        console.log("♻️ Reconnecting:", sessionNumber);

        startSession(sessionNumber); // 🔥 auto reconnect
    }
}

initSessions();
// 👇 Start cron when server starts
const userRoutes = require("./routes/user.route");
const sessionRoutes = require("./routes/session.route");
const messageRoutes = require("./routes/message.route");
const groupRoutes = require("./routes/group.route");
const templateRoutes = require("./routes/templateRoutes");
const campaignRoutes=require("./routes/campaign.route");

const { startCronJob } = require("./services/CRONS/auto_marketing.cron");
startCronJob();

const app = express();

app.use(express.json());

app.use("/api/user", userRoutes);
app.use("/api/session", sessionRoutes);
app.use("/api/message", messageRoutes);
app.use("/api/group", groupRoutes);
app.use("/api/template", templateRoutes);
app.use("/api/campaign", campaignRoutes);

module.exports = app;