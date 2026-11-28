const express = require("express");
const router = express.Router();

const gradesController = require("../controllers/grade.controllers");
const asyncHandler = require("../utils/asyncHandler");
const { authRole } = require("../middlewares/role");
const Id = require("../middlewares/id");

router.post("/adding-Grades", authRole(["admin"]), asyncHandler(gradesController.create));
router.get("/getAll", authRole(["admin"]), asyncHandler(gradesController.getAll));
router.get(
  "/my-grades",
  authRole(["parent"]),
  asyncHandler(gradesController.getMyGrades)
);

router.get(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(gradesController.getById)
);
router.put(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(gradesController.update)
);
router.delete(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(gradesController.remove)
);

module.exports = router;