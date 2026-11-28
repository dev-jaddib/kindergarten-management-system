const express = require("express");
const router = express.Router();
const userController = require("../controllers/users.controllers");
const asyncHandler = require("../utils/asyncHandler");
const Id = require("../middlewares/id");
const auth = require("../middlewares/auth");
const { authRole } = require("../middlewares/role");

router.post("/signup", asyncHandler(userController.signup));
router.post("/login", asyncHandler(userController.login));
router.post("/logout", auth, asyncHandler(userController.logout));

router.get("/profile", auth, asyncHandler(userController.profile));

router.get("/getAll", authRole(["admin"]), asyncHandler(userController.getAll));

router.get(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(userController.getById),
);
router.put(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(userController.update),
);
router.delete(
  "/:id",
  Id,
  authRole(["admin"]),
  asyncHandler(userController.remove),
);

module.exports = router;
