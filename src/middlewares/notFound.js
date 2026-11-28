const collection = require("../utils/collection");

//
const notFound = (req, res, next) => {
  res.status(404).json(collection.failed("Not Found"));
};

module.exports = notFound;
