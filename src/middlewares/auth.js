const User = require("../models/User");
const collection = require("../utils/collection");
const jwtService = require("../utils/jwtService");
//ل
const auth = async (req, res, next) => {
  try {
    const { authorization } = req.headers;

    if (typeof authorization !== "string" || !authorization.trim()) {
      return res.status(401).json(collection.failed("Unauthorized"));
    }

    const header = authorization.trim();
    const bearerMatch = /^Bearer\s+(.+)$/i.exec(header);
    const token = bearerMatch ? bearerMatch[1].trim() : header;

    if (!token) {
      return res.status(401).json(collection.failed("Unauthorized"));
    }

    const decoded = jwtService.verify(token);
    if (!decoded || !decoded.email) {
      return res
        .status(401)
        .json(collection.failed("Unauthorized", "Invalid Token"));
    }

    const user = await User.findOne({ email: decoded.email }).select(
      "-password",
    );
    if (!user) {
      return res
        .status(401)
        .json(collection.failed("Unauthorized", "Invalid User"));
    }

    req._user = user;
    return next();
  } catch (error) {
    return res
      .status(401)
      .json(collection.failed("Unauthorized", error.message));
  }
};

module.exports = auth;
