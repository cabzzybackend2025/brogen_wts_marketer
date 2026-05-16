const jwt = require("jsonwebtoken");
require("dotenv").config();
const JWT_SECRET = process.env.JWT_SECRET||"brogen_wts_marketer_secret_key";

exports.encodeToken = function (data) {
  try {
    const token = jwt.sign(JSON.parse(JSON.stringify(data)), JWT_SECRET);
    return token;
  } catch (error) {
    console.log("error while encoding the token", error);
    return error;
  }
};

exports.decodeToken = function (encToken) {
  try {
    const token = jwt.verify(encToken, JWT_SECRET);
    return token;
  } catch (error) {
    console.log("error while decoding the token", error);
    return error;
  }
};
