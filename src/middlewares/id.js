const mongoose = require("mongoose");
const collection = require("../utils/collection");

//للتحقق من صحة id
const id = (req, res, next) => {
  const id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json(collection.failed("Invalid ID"));
  }

  next();
};
module.exports = id;
