const express = require("express");
const collection = require("../utils/collection");
const router = express.Router();

router.get("/", (req, res) =>
  res.status(200).json(collection.success("Server is Healthy")),
);

module.exports = router;
