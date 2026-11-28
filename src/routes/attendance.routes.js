const express = require("express");
const router = express.Router();

const asyncHandler = require("../utils/asyncHandler");
const Id = require("../middlewares/id");
const { authRole } = require("../middlewares/role");
const attendanceController = require("../controllers/attendance.controllers");

router.post(
  "/record-attendance",
  authRole(["admin"]),
  asyncHandler(attendanceController.create),
);

router.get(
  "/getAll",
  authRole(["admin"]),
  asyncHandler(attendanceController.getAll),
);

router.get(
  "/my-attendance",
  authRole(["parent"]),
  asyncHandler(attendanceController.getMyAttendance),
);

router.get(
  "/:id",
  Id,
  authRole(["admin", "parent"]),
  asyncHandler(attendanceController.getById),
);

router.put(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(attendanceController.update),
);

router.delete(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(attendanceController.remove),
);

module.exports = router;
