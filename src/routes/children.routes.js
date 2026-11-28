const express = require("express");
const router = express.Router();

const asyncHandler = require("../utils/asyncHandler");
const Id = require("../middlewares/id");
const { authRole } = require("../middlewares/role");
const childrenController = require("../controllers/children.controllers");

router.post(
  "/create",
  authRole(["admin"]),
  asyncHandler(childrenController.create),
);

router.get(
  "/getAll",
  authRole(["admin"]),
  asyncHandler(childrenController.getAll),
);

router.get(
  "/my-children",
  authRole(["parent"]),
  asyncHandler(childrenController.getMyChildren),
);

router.get(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(childrenController.getById),
);

router.put(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(childrenController.update),
);

router.delete(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(childrenController.remove),
);

module.exports = router;
