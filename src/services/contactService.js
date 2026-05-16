const Contact = require("../models/contact.model");

async function saveParticipantsToDB(participants) {
    for (const p of participants) {

        const jid = p.id;

        let phoneNumber = "";
        let lid = "";

        // ✅ STEP 1: phoneNumber extract karo (priority wise)
        if (p.phoneNumber) {
            phoneNumber = p.phoneNumber.split("@")[0];
        } else if (p.pn) {
            phoneNumber = p.pn.split("@")[0];
        } else if (jid.includes("@s.whatsapp.net")) {
            phoneNumber = jid.split("@")[0];
        }

        // ✅ STEP 2: LID extract karo
        if (jid.includes("@lid")) {
            lid = jid;
        }

        // ❗ IMPORTANT: skip agar phoneNumber nahi mila
        if (!phoneNumber) continue;

        await Contact.updateOne(
            { phoneNumber }, // 👈 simple & safe match
            {
                $set: {
                    phoneNumber,
                    lid,
                    // name: p.notify || p.name || ""
                }
            },
            { upsert: true }
        );
    }
}

module.exports = saveParticipantsToDB;