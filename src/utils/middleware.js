const apiResponse = require("./api.response");
const jwt = require("./jwt.js");
const messages = require("./message.json");
const enums = require("./enums.json");
const log = require("./logger.js");
const User = require("../models/user.model");

module.exports = {
  auth: ({ isTokenRequired = true, usersAllowed = [] } = {}) => {
    return async (req, res, next) => {
      try {
        //* get token from request header and remove Bearer from it
        let token = (
          req.header("x-auth-token") ||
          req.header("Authorization") ||
          req.query.authToken
        )?.replace(/Bearer +/g, "");

        //* check if token is required and token is present in the request header or not
        if (isTokenRequired && !token) {
          return apiResponse.UNAUTHORIZED({
            res,
            message: messages.TOKEN_REQUIRED,
            data: {},
          });
        }

        if (!isTokenRequired && !token) return next();

        //* decode token and get user details from it
        let decoded = jwt.decodeToken(token);
        log.info(`[DECODED] [CONTENT: ${JSON.stringify(decoded)}]`);

        //* check if token is valid or not
        if (!decoded?._id && !decoded.phoneNumber) {
          return apiResponse.UNAUTHORIZED({
            res,
            message: messages.INVALID_TOKEN,
            data: {},
          });
        }

        //* get user details from database
        let user = await User.findOne({
          ...(decoded._id && { _id: decoded._id }),
          ...(decoded.phoneNumber && { phoneNumber: decoded.phoneNumber }),
          isDeleted: false,
        })
          .populate("roleId")
          .lean();

        //* check if user is deleted or not
        if (!user) {
          return apiResponse.NOT_FOUND({
            res,
            message: "User not found.",
            data: {},
          });
        }

        //* ✅ Check if token matches stored x_auth_token
        if (user.x_auth_token !== token) {
          return apiResponse.UNAUTHORIZED({
            res,
            message: "Session expired. Please log in again.",
            data: {},
          });
        }

        //* check if user is active or not
        if (user.isDeleted) {
          return apiResponse.UPGRADE_REQUIRED({
            res,
            message: messages.DEACTIVTE_USER,
          });
        }

        //* set user details in request object
        req.user = {
          ...decoded,
          ...user,
          _id: user._id.toString(),
          role: user?.roleId?.role,
        };

        //* check if user is admin or not
        if (req.user.user_type === enums.USER_TYPE.ADMIN || usersAllowed.includes("*")) {
          return next();
        }

        //* check if user is allowed to access the resource or not
        if (usersAllowed.includes(req.user.user_type)) return next();

        return apiResponse.UNAUTHORIZED({ res, message: messages.UNAUTHORIZED });

      } catch (error) {
        log.error(`[AUTH ERROR] ${error.message}`);
        return apiResponse.UNAUTHORIZED({
          res,
          message: messages.INVALID_TOKEN,
          data: {},
        });
      }
    };
  },
};