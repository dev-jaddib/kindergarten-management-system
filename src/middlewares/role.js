const auth = require("./auth");
const collection = require("../utils/collection");

const role = (roles) => (req, res, next) => {
  const userRole = req._user ? req._user.role : null;

  if (!userRole || !roles.includes(userRole)) {
    return res
      .status(403)
      .json(collection.failed("Forbidden - Insufficient permissions"));
  }

  return next();
};

const authRole = (roles) => [auth, role(roles)];

module.exports = {
  authRole,
  role,
};
