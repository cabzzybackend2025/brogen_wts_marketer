const { fetchAllGroupsMetadata } = require("../services/whatsappService");


function checkIsCommunity(jid, sessionNumber) {
    // WhatsApp mein communities aksar "@g.us" use karti hain lekin unka 
    // metadata different hota hai. Agar aap specific suffix check karna chahte hain:
    const isCommunity = jid.endsWith('@community') || jid.includes('newsletter');

    // Result object jo session number bhi return karega
    const response = {
        session: sessionNumber,
        jid: jid,
        isCommunity: isCommunity,
        timestamp: new Date().toLocaleString()
    };
console.log("response ==========================================",response)
    if (response.isCommunityAnnounce) {
        return true
    } else {
       return false
    }

}

const checkGroupStatusByCode = async (fullInviteLink, sock) => {

    console.log("=======================checkGroupStatusByCode==============================",fullInviteLink)
    try {
        const inviteCode = fullInviteLink.replace("https://chat.whatsapp.com/", "");
        
        // 1. Group ki ID nikalne ke liye invite info fetch karein
        const groupInfo = await sock.groupGetInviteInfo(inviteCode);
        const groupId = groupInfo.id;

        try {
            // 2. Metadata mangne ki koshish karein
            const metadata = await sock.groupMetadata(groupId);
            
            if (metadata) {
                console.log(`Aap "${groupInfo.subject}" mein pehle se join hain.`);
                return { joined: true, metadata: groupInfo };
            }
        } catch (err) {
            // Agar aap join nahi hain, toh groupMetadata fetch nahi hoga (403 error)
            console.log(`Aap "${groupInfo.subject}" mein join NAHI hain.`);
            return { joined: false, metadata: groupInfo };
        }

    } catch (error) {
        console.error("Invalid Invite Code:", error.message);
        return { joined: false, error: error.message };
    }
}

const getGroupDetailsById = async (groupId, sock) => {
    try {
        // 1. Check karein ki ID sahi format mein hai ya nahi
        if (!groupId.endsWith('@g.us')) {
            groupId = `${groupId}@g.us`;
        }

        console.log("Fetching details for:", groupId);

        // 2. Metadata fetch karein (Subject, Owner, Description, etc.)
        const metadata = await sock.groupMetadata(groupId);

        // 3. Invite Code fetch karein (Sirf Admin nikal sakta hai ya Settings allow karein)
        // Note: Agar bot admin nahi hai, toh ye step error de sakta hai
        let inviteLink = "N/A";
        try {
            const code = await sock.groupInviteCode(groupId);
            inviteLink = `https://chat.whatsapp.com/${code}`;
        } catch (linkError) {
            console.log("Invite link nahi nikal paye (Bot admin nahi hoga ya permission nahi hogi).");
        }

        return {
            status: true,
            subject: metadata.subject,
            id: metadata.id,
            inviteLink: inviteLink,
            size: metadata.participants.length,
            owner: metadata.owner,
            description: metadata.desc?.toString() || "No Description",
            metadata: metadata // Pura raw data bhi return kar rahe hain
        };

    } catch (error) {
        console.error("Error fetching group details:", error.message);
        return {
            status: false,
            error: error.message === "not-authorized" ? "Aap is group mein nahi hain" : error.message
        };
    }
}

const fetchGroupDetails = async (groupJid, sock) => {
    try {
        // 1. Group JID format check karein (@g.us lagana zaroori hai)
        const formattedJid = groupJid.includes('@g.us') ? groupJid : `${groupJid}@g.us`;

        // 2. Metadata fetch karein (Name, Participants count etc.)
        const metadata = await sock.groupMetadata(formattedJid);

        // 3. Invite Link fetch karein
        // Note: Ye tabhi work karega jab session number group ka ADMIN hoga
        let inviteLink = null;
        try {
            const code = await sock.groupInviteCode(formattedJid);
            inviteLink = `https://chat.whatsapp.com/${code}`;
        } catch (err) {
            console.log("Link fetch failed (Bot admin nahi hai):", err.message);
            inviteLink = "Aap admin nahi hain, isliye link fetch nahi ho paya.";
        }

        return {
            id: metadata.id,
            subject: metadata.subject,
            owner: metadata.owner,
            creation: metadata.creation,
            size: metadata.participants.length,
            desc: metadata.desc?.toString() || "",
            inviteLink: inviteLink
        };

    } catch (error) {
        throw new Error("Group not found or no access: " + error.message);
    }
};
// Use kaise karein:
// const data = await getGroupDetailsById("1234567890@g.us", sock);
// console.log(data.inviteLink);


module.exports = { 
    checkIsCommunity,
    checkGroupStatusByCode,
    fetchGroupDetails
}