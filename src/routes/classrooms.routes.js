const express = require("express");
const router = express.Router();

const asyncHandler = require("../utils/asyncHandler");
const Id = require("../middlewares/id");
const { authRole } = require("../middlewares/role");
const classroomsController = require("../controllers/classrooms.controllers");

router.post(
  "/create",
  authRole(["admin"]),
  asyncHandler(classroomsController.create),
);
router.get(
  "/getAll",
  authRole(["admin"]),
  asyncHandler(classroomsController.getAll),
);

router.get(
  "/:id",
  authRole(["admin"]),
  Id,
  asyncHandler(classroomsController.getById),
);
router.put(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(classroomsController.update),
);
router.delete(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(classroomsController.remove),
);

module.exports = router;
