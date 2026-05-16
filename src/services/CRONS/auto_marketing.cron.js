// const cron = require('node-cron'); const axios = require("axios");

// const campaignModel = require('../../models/campaign.model');

// function randomDelay(minMs, maxMs) {
//     return Math.floor(Math.random() * (maxMs - minMs) + minMs);
// }

// function sleep(ms) {
//     return new Promise(resolve => setTimeout(resolve, ms));
// }

// const axios = require("axios");
// const groupModel = require('../../models/group.model');

// async function fetchAllGroups(sessionNumber) {
//     try {
//         const response = await axios.post(
//             "http://localhost:3000/api/group/fetch-all",
//             {
//                 sessionNumber: sessionNumber
//             },
//             {
//                 headers: {
//                     "Content-Type": "application/json"
//                 }
//             }
//         );

//         console.log("✅ Groups Data:", response.data);
//         return response.data;

//     } catch (error) {
//         console.error("❌ Error fetching groups:", error.message);
//     }
// }

// async function runCampaign({ sessionNumber, group_ids, message }) {
//     console.log("---------->>sessionNumber, group_ids, message", sessionNumber, group_ids, message)
//     for (const group of group_ids) {
//         try {
//             await axios.post("http://localhost:3000/api/message/send", {
//                 sessionNumber,
//                 number: group,
//                 message
//             });

//             console.log(`✅ Sent to ${group}`);

//             // ⏳ Random delay 1–2 min
//             const delay = randomDelay(30000, 120000);
//             console.log(`⏱ Waiting ${delay / 1000}s`);
//             await sleep(delay);

//         } catch (err) {
//             console.error(`❌ Failed for ${group}`, err.message);
//         }
//     }
// }
// cron.schedule('0 12 * * *', async () => {
//     console.log("🚀 Running campaigns of auto-marketing...");

//     //step:1 find the campaigns
//     let available_campaigns = await campaignModel.find({ is_live: true });

//     for (let index = 0; index < available_campaigns.length; index++) {
//         const element = available_campaigns[index];
//         let sessionNumber = element.sessionNumber;
//         //step: 1 migrate the groups info from the wts
//         await fetchAllGroups(sessionNumber);

//         let groups = await groupModel.find({ sessionNumber }, { groupId: 1 });
//         let group_ids = groups.map(x => x.groupId)
//         let message = element.message

//         runCampaign({ sessionNumber, group_ids, message });
//     }

// });


// module.exports = {
//     startCronJob
// };



//////++++++++++++++++++++++++++++++++++++++++++ UPADATED CODE =========================
// services/cronService.js

const cron = require("node-cron");
const axios = require("axios");

const campaignModel = require("../../models/campaign.model");
const groupModel = require("../../models/group.model");

/* ------------------ UTIL FUNCTIONS ------------------ */

function randomDelay(minMs = 6000, maxMs = 60000) {
    return Math.floor(Math.random() * (maxMs - minMs) + minMs);
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ------------------ API CALLS ------------------ */

// Fetch latest groups from WhatsApp & sync DB
async function fetchAllGroups(sessionNumber) {
    try {
        const response = await axios.post(
            "http://localhost:3000/api/group/fetch-all",
            { sessionNumber },
            { headers: { "Content-Type": "application/json" } }
        );

        console.log(`📦 Groups synced for session: ${sessionNumber}`);
        return response.data;

    } catch (error) {
        console.error(`❌ Group fetch failed (${sessionNumber}):`, error.message);
        throw error;
    }
}

// Send message to one group
async function sendMessage(sessionNumber, groupId, message) {
    try {
        await axios.post("http://localhost:3000/api/message/send", {
            sessionNumber,
            number: groupId,
            message
        });

        console.log(`✅ Sent → ${groupId}`);

    } catch (error) {
        console.error(`❌ Failed → ${groupId}:`, error.message);
    }
}

/* ------------------ CAMPAIGN LOGIC ------------------ */

async function runCampaign({ sessionNumber, groupIds, message }) {
    console.log(`🚀 Campaign started | Session: ${sessionNumber}`);
    console.log(`📊 Total groups: ${groupIds.length}`);

    for (let i = 0; i < groupIds.length; i++) {
        const groupId = groupIds[i];

        await sendMessage(sessionNumber, groupId, message);

        // ⏳ Random delay (5s – 30s)
        const delay = randomDelay(5000, 30000);
        console.log(`⏱ Waiting ${Math.floor(delay / 1000)}s...`);

        await sleep(delay);
    }

    console.log(`✅ Campaign completed | Session: ${sessionNumber}`);
}

/* ------------------ MAIN CRON ------------------ */

async function processCampaigns() {
    console.log("🚀 Auto-marketing cron triggered");

    try {
        // 1. Get active campaigns
        const campaigns = await campaignModel.find(
            // { isLive: true }
        );

        if (!campaigns.length) {
            console.log("⚠️ No active campaigns found");
            return;
        }

        console.log(`📢 Active campaigns: ${campaigns.length}`);

        // 2. Process campaigns one-by-one (IMPORTANT: avoid spam burst)
        for (const campaign of campaigns) {
            try {

                let messages = [
                    `🎁 1 Month FREE 🎁

✅ कोई कमीशन नहीं
✅ दिन-रात लगातार बुकिंग्स
✅ इंस्टेंट नोटिफिकेशन – हर राइड की खबर सबसे पहले 🔔

📥 ऐप
https://play.google.com/store/apps/details?id=com.cabzzy.app

#Team Cabzzy.‌​⁠‍`,

                    `🎯 Try FREE 1 Month

❌ No charges  
📊 Regular bookings  
🔔 Instant notification  

📥 Download App:
https://play.google.com/store/apps/details?id=com.cabzzy.app

#TeamCabzzy‍​⁠‌‍​`,

                    `🚖 1 महीना FREE

✔️ No commission  
🕒 24x7 rides  
⚡ Fast updates  

📲 Install:
https://play.google.com/store/apps/details?id=com.cabzzy.app

#TeamCabzzy‌‍​‍`,

                    `💥 1 Month FREE Use

❌ Zero commission  
📊 Continuous bookings  
🔔 Instant alerts  

👉 App Link:
https://play.google.com/store/apps/details?id=com.cabzzy.app

#TeamCabzzy‌⁠‍‍`,

                    `1 महीने तक free service

कोई कमीशन नहीं देना है।
24 घंटे बुकिंग्स मिलती हैं।
हर राइड की तुरंत जानकारी मिलती है।

ऐप लिंक:
https://play.google.com/store/apps/details?id=com.cabzzy.app

#Team Cabzzy.​‌​⁠​`
                ];
                //                 let messages = [

                //                     `1 महीने की निःशुल्क सेवा

                // कोई कमीशन नहीं लिया जाता है।
                // दिन और रात के दौरान लगातार बुकिंग्स उपलब्ध रहती हैं।
                // हर राइड की जानकारी आपको तुरंत नोटिफिकेशन के माध्यम से मिलती है।

                // ऐप के लिए:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने तक फ्री इस्तेमाल करें

                // इसमें कोई कमीशन नहीं है।
                // आपको हर समय बुकिंग्स मिलती रहेंगी।
                // राइड की जानकारी तुरंत नोटिफिकेशन में मिलती है।

                // ऐप डाउनलोड करें:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free access available

                // No commission charged.
                // Bookings run continuously day and night.
                // Instant notifications for every ride.

                // Download app:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने तक बिना किसी शुल्क के सेवा उपलब्ध है।

                // कोई कमीशन नहीं लिया जाएगा।
                // दिन-रात बुकिंग्स मिलती रहती हैं।
                // हर राइड की सूचना तुरंत प्राप्त होती है।

                // ऐप लिंक:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free use

                // No commission involved.
                // Regular bookings available 24x7.
                // Get instant updates for every ride.

                // App link:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने फ्री service

                // Koi commission nahi hai.
                // 24x7 bookings milti rehti hai.
                // Har ride ka instant notification milta hai.

                // App download:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `Try for 1 month free

                // No commission charges.
                // Continuous bookings available.
                // Instant ride alerts on your phone.

                // Install app:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने का फ्री ट्रायल

                // कोई कमीशन नहीं।
                // हर समय बुकिंग्स उपलब्ध।
                // राइड की तुरंत जानकारी मिलती है।

                // ऐप डाउनलोड:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free

                // Zero commission.
                // Bookings available all day.
                // Get notified instantly for rides.

                // App:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने तक free use

                // Koi extra charge nahi.
                // Din raat bookings aati rehti hai.
                // Instant ride updates milte hai.

                // App link:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने की मुफ्त सुविधा

                // कोई कमीशन नहीं देना होगा।
                // लगातार बुकिंग्स मिलती रहती हैं।
                // हर राइड की सूचना तुरंत मिलती है।

                // डाउनलोड करें:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free access

                // No commission at all.
                // 24/7 bookings available.
                // Instant ride notification system.

                // Download:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने तक बिना शुल्क

                // कोई कमीशन नहीं लगेगा।
                // दिन और रात दोनों समय बुकिंग्स मिलती हैं।
                // राइड की सूचना तुरंत मिलती है।

                // ऐप:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free

                // No commission.
                // Non-stop bookings.
                // Instant alerts for rides.

                // Install:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने free 

                // Koi commission nahi.
                // Regular bookings milti hai.
                // Har ride ka turant update milta hai.

                // App:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `Free for 1 month

                // Zero commission.
                // Bookings available anytime.
                // Instant ride updates.

                // App download:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 महीने तक free service

                // कोई कमीशन नहीं देना है।
                // 24 घंटे बुकिंग्स मिलती हैं।
                // हर राइड की तुरंत जानकारी मिलती है।

                // ऐप लिंक:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free use

                // No extra charges.
                // Continuous ride bookings.
                // Instant notifications.

                // App:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app 

                // #Team Cabzzy.`,

                //                     `1 महीने तक free access

                // Koi commission charge nahi.
                // Din bhar bookings milti hai.
                // Ride ki info turant milti hai.

                // Download app:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.`,

                //                     `1 month free available

                // No commission needed.
                // Bookings available all the time.
                // Instant ride alerts.

                // Get the app:
                // https://play.google.com/store/apps/details?id=com.cabzzy.app

                // #Team Cabzzy.
                // `

                //                 ];
                let randomIndex = Math.floor(Math.random() * messages.length);
                let message = messages[randomIndex]
                let { sessionNumber,
                    // message
                } = campaign;

                console.log(`\n🎯 Processing campaign → ${sessionNumber}`);

                // Step 1: Sync groups
                await fetchAllGroups(sessionNumber);

                // Step 2: Get groups from DB
                const groups = await groupModel.find(
                    {
                        sessionNumber: sessionNumber,
                        "data.isCommunity": false,
                        "data.isCommunityAnnounce": false
                    },
                    { groupId: 1 }
                );

                const groupIds = groups.map((g) => g.groupId);

                if (!groupIds.length) {
                    console.log(`⚠️ No groups found for ${sessionNumber}`);
                    continue;
                }

                // Step 3: Run campaign
                await runCampaign({
                    sessionNumber,
                    groupIds,
                    message
                });

            } catch (err) {
                console.error("❌ Campaign failed:", err.message);
            }
        }

    } catch (err) {
        console.error("❌ Cron error:", err.message);
    }
}

/* ------------------ CRON SCHEDULER ------------------ */

function startCronJob() {
    cron.schedule(
        "0 12 * * *", // ⏰ 12:00 PM daily
        async () => {
            await processCampaigns();
        },
        {
            timezone: "Asia/Kolkata"
        }
    );

    console.log("⏰ Cron scheduled at 12:00 PM (Asia/Kolkata)");
}

/* ------------------ EXPORT ------------------ */

module.exports = {
    startCronJob,
    processCampaigns
};