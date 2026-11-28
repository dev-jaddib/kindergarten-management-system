const collection = require("../utils/collection");

const error = (err, req, res, next) => {
  const message = err.message;
  res.status(500).json(collection.failed(message));
};
module.exports = error;
