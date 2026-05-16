const Group = require("../models/group.model");
const GroupInvite = require("../models/groupInviteLink.model")
const { sessions } = require("../services/whatsappService")

async function saveGroupToDB(groupData, sessionNumber) {
    console.log("groupData ================================================", groupData.id)
    try {
        if (!groupData?.id) {
            return { success: false, error: "Invalid group ID" };
        }

        const saved = await Group.findOneAndUpdate(

            { groupId: groupData.id }, // match by groupId
            {
                groupId: groupData.id,
                sessionNumber: sessionNumber,
                isJoined: true,
                data: groupData
            },
            // { upsert: true, new: true } // insert ya update
            {
                upsert: true, // Create record if not found
                returnDocument: 'after' // Return the updated document instead of the old one
            }
        );

        /*
        if data exist = data update
        else data insert new record
        */

        return { success: true, data: saved };

    } catch (error) {
        return { success: false, error: error.message };
    }
}



const processInviteLinks = async (links, sessionNumber) => {
    const results = { saved: 0, duplicates: 0, errors: 0 };
    const groupLinkRegex = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/;

    // Ensure links is an array
    const linksArray = typeof links === 'string' ? [links] : links;

    for (const link of linksArray) {
        const match = link.match(groupLinkRegex);

        if (match) {
            const inviteCode = match[1];
            const fullLink = `https://chat.whatsapp.com/${inviteCode}`;

            try {
                const update = await GroupInvite.updateOne(
                    { inviteCode: inviteCode },
                    {
                        $setOnInsert: {
                            inviteLink: fullLink,
                            status: 'pending',
                            // sessionNumber: sessionNumber // Logic added here
                        }
                    },
                    { upsert: true }
                );

                if (update.upsertedCount > 0) {
                    results.saved++;
                } else {
                    results.duplicates++;
                }
            } catch (dbErr) {
                results.errors++;
            }
        } else {
            results.errors++;
        }
    }
    return results;
};


// Helper function: Random delay create karne ke liye
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));


const processGroupJoins = async (sessionNumber, sock) => {
    // 1. Sirf 5-10 pending groups uthayein (Batching)
    const pendingGroups = await GroupInvite.find({ status: 'pending' }).limit(10);

    if (pendingGroups.length === 0) {
        console.log("No pending groups to join.");
        return { message: "No pending groups found" };
    }

    for (const group of pendingGroups) {
        try {
            console.log(`Attempting to join: ${group.inviteCode}`);

            // 2. WhatsApp Joining Logic (Baileys/Socket example)
            const res = await sock.groupAcceptInvite(group.inviteCode);

            // 3. Success Update
            if (res) {
                group.status = 'joined';
                group.joinedBy = sessionNumber;
                await group.save();

                console.log(`Successfully joined: ${group.inviteCode}`);
            } else {
                // throw new Error("Join failed");
            }
            // 4. RATE LIMIT: 30-60 seconds ka random delay (Jitter)
            const randomDelay = Math.floor(Math.random() * (60000 - 30000 + 1) + 30000);
            console.log(`Waiting for ${randomDelay / 1000}s to mimic human behavior...`);
            await wait(randomDelay);

        } catch (error) {
            console.error(`Error Details for ${group.inviteCode}:`, error);

            // Error ka message database mein save karein taaki aap baad mein check kar sakein
            group.status = 'failed';
            group.errorMessage = error.message || "Unknown Error";

            // Scenario 1: Private Group with Admin Approval
            // Agar group "Private" hai aur wahan 'Admin Approval' on hai, 
            // toh Baileys ya library "401 Unauthorized" ya "Approval Required" error deti hai.
            if (error.message.includes('401') || error.message.includes('not-authorized')) {
                group.status = 'failed';
                group.errorMessage = "Admin Approval Required (Private Group)";
            }

            // Scenario 2: Invite Link Revoked/Expired
            else if (error.message.includes('410')) {
                group.status = 'expired';
                group.errorMessage = "Invite Link Revoked/Reset by Admin";
            }

            // Scenario 3: Group Full
            else if (error.message.includes('403')) {
                group.status = 'failed';
                group.errorMessage = "Group is Full (1024 limit reached)";
            }

            await group.save();
        }
    }
    return { processedCount: pendingGroups.length };
};


const joinSingleGroup = async (sock, inviteCode) => {
    try {
        // Invite code ko clean karna (agar pura URL ho toh)
        const cleanCode = inviteCode.replace("https://chat.whatsapp.com/", "");

        // Baileys Join Method
        const response = await sock.groupAcceptInvite(cleanCode);

        // Human behavior mimic karne ke liye thoda delay (Optional but recommended)
        await wait(2000);

        return { success: true, groupId: response };
    } catch (error) {
        // Error handling simplified
        let status = 'failed';
        let message = error.message || "Unknown Error";

        if (error.message.includes('401')) message = "Admin Approval Required";
        else if (error.message.includes('410')) message = "Link Expired/Revoked";
        else if (error.message.includes('403')) message = "Group is Full";
        else if (error.message.includes('409')) message = "Already in Group";

        return { success: false, status, message };
    }
};


const fetchInviteLink = async (groupJid, sock) => {
    // const sock = sessions[sessionNumber];

    // Check agar session exist karta hai ya nahi
    if (!sock) {
        throw new Error(`Session ${sessionNumber} active nahi hai.`);
    }

    try {
        const code = await sock.groupInviteCode(groupJid);
        if (!code) {
            throw new Error("Could not generate code. Check if bot is Admin.");
        }
        return `https://chat.whatsapp.com/${code}`;
    } catch (err) {
        throw new Error(err.message);
    }
};


module.exports = {
    saveGroupToDB,
    processInviteLinks,
    processGroupJoins,
    joinSingleGroup,
    fetchInviteLink
};