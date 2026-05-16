// Function to send OTP with the Fast2SMS API
const axios = require("axios");
const axiosRetry = require("axios-retry").default; // <== FIX: `.default`

// Add automatic retry on failure (e.g. 500, 503)
axiosRetry(axios, {
  retries: 2,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => {
    return (
      axiosRetry.isNetworkOrIdempotentRequestError(error) ||
      error?.response?.status >= 500
    );
  },
});

const enums = require("./enums.json");

async function sendOTPWithTheFast2SMS(sessionNumber, otp) {
  try {
    const payload = {
      route: "dlt",
      sender_id: "CABZZY",
      message: "209370",//message or template_id
      variables_values: String(otp),
      numbers: sessionNumber
    };

    const response = await axios.post(
      "https://www.fast2sms.com/dev/bulkV2",
      payload,
      {
        headers: {
          authorization: "LHAZbizOelKTYu8EQGIJo4V97Pam5p2wSf1gyDBxnhsqFc0Nr359uUNpndyJO3F6eriWVwbkXGqKQoxR",
          "Content-Type": "application/json"
        }
      }
    );

    console.log("SMS Sent Successfully:", response.data);
    return response.data;

  } catch (error) {
    console.error(
      "SMS Error:",
      error.response ? error.response.data : error.message
    );
    throw error;
  }
}

//==================================== Alert messages to Telegram =======================================================================

// Function to send Alert messages to Telegram.
const sendIMPmsgWithTheTelegram = async (MESSAGE, BOT_TOKEN = enums.TELEGRAM.BOT.CABZZY_BOT, CHAT_ID = enums.TELEGRAM.CHAT_ID.CABZZY_PARTNERS) => {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const params = {
      chat_id: CHAT_ID,
      text: MESSAGE,
      parse_mode: "Markdown"
    };

    const response = await axios.post(url, params);
    console.log("✅ Message sent successfully:", response.data);
  } catch (error) {
    console.error("❌ Error sending message:", error.response?.data || error.message);
  }
}

//==================================== OTP sending with APIHOME==================================================
const APIHOME_API_KEY = process.env.APIHOME_API_KEY || "f914b81f170fbd869986a1469e911cbd77475"

const sendOTPWithTheAPIHOME = async (sessionNumber, otp) => {
  try {
    console.log("----sessionNumber,otp", sessionNumber, otp)

    // const url = `https://2factor.in/API/V1/${TOFACTOR_API_KEY}/SMS/${sessionNumber}/AUTOGEN/Cabzzy`;
    const url = `https://apihome.in/panel/api/bulksms/?key=${APIHOME_API_KEY}&mobile=${sessionNumber}&otp=${otp}`;

    const res = await axios.get(url);
    console.log("Send OTP Response by API-HOME:", res.data);

    // Get session_id from response
    const session_id = res.data.Details;
    console.log("Session ID:", session_id);

    // Store session_id in your DB (with mobile + expiry)
    return session_id;
  } catch (error) {
    console.error("Error sending OTP with Baileys:", error);
    return false; // Return false if there was an error
  }
}

// Export the functions
module.exports = {
  sendOTPWithTheFast2SMS,
  sendIMPmsgWithTheTelegram,
  sendOTPWithTheAPIHOME
};
