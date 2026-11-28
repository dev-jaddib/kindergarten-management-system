const Children = require("../models/Children");
const User = require("../models/User");
const Classroom = require("../models/Classroom");
const collection = require("../utils/collection");

class ChildrenController {
  //اضافة طفل جديد بواسطة الادمن
  create = async (req, res) => {
    const { fullName, dateOfBirth, phone, usersId, classroomsId } = req.body;

    if (!fullName || !dateOfBirth || !phone || !usersId || !classroomsId) {
      return res.status(400).json(collection.failed("All fields are required"));
    }

    const parent = await User.findById(usersId);
    if (!parent) {
      return res.status(404).json(collection.failed("Parent user not found"));
    }

    const classroom = await Classroom.findById(classroomsId);
    if (!classroom) {
      return res.status(404).json(collection.failed("Classroom not found"));
    }

    const payload = {
      fullName: typeof fullName === "string" ? fullName.trim() : fullName,
      dateOfBirth,
      phone: typeof phone === "string" ? phone.trim() : phone,
      usersId,
      classroomsId,
    };

    const child = await Children.create(payload);

    return res
      .status(201)
      .json(collection.success("Created Child Successfully", child));
  };

  //جلب جميع الاطفال مع تقسيم الصفحات
  getAll = async (req, res) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;

    const children = await Children.paginate(page, limit, {}, [
      { path: "usersId", select: "name email role" },
      { path: "classroomsId", select: "name teacherName" },
    ]);

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", children));
  };

  //جلب جميع اطفال ولي الامر المسجل دخوله فقط
  getMyChildren = async (req, res) => {
    const children = await Children.find({ usersId: req._user._id })
      .populate("usersId", "name email")
      .populate("classroomsId", "name teacherName")
      .sort({ createdAt: -1 });

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", children));
  };

  //جلب طفل محدد بواسطة الادمن
  getById = async (req, res) => {
    const child = await Children.findById(req.params.id)
      .populate("usersId", "name email role")
      .populate("classroomsId", "name teacherName");

    if (!child) {
      return res.status(404).json(collection.failed("Child Not Found"));
    }

    if (
      req._user.role === "parent" &&
      child.usersId._id.toString() !== req._user._id.toString()
    ) {
      return res
        .status(403)
        .json(
          collection.failed("Forbidden - You can only view your own child"),
        );
    }

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", child));
  };

  //تعديل بيانات طفل بواسطة الادمن
  update = async (req, res) => {
    const { fullName, dateOfBirth, phone, usersId, classroomsId } = req.body;
    const updates = {};

    if (fullName !== undefined) {
      updates.fullName =
        typeof fullName === "string" ? fullName.trim() : fullName;
    }

    if (dateOfBirth !== undefined) {
      updates.dateOfBirth = dateOfBirth;
    }

    if (phone !== undefined) {
      updates.phone = typeof phone === "string" ? phone.trim() : phone;
    }

    if (usersId !== undefined) {
      const parent = await User.findById(usersId);
      if (!parent) {
        return res.status(404).json(collection.failed("Parent user not found"));
      }
      updates.usersId = usersId;
    }

    if (classroomsId !== undefined) {
      const classroom = await Classroom.findById(classroomsId);
      if (!classroom) {
        return res.status(404).json(collection.failed("Classroom not found"));
      }
      updates.classroomsId = classroomsId;
    }

    const child = await Children.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("usersId", "name email")
      .populate("classroomsId", "name teacherName");

    if (!child) {
      return res.status(404).json(collection.failed("Child Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Updated Child Successfully", child));
  };

  //حذف طفل بواسطة الادمن
  remove = async (req, res) => {
    const child = await Children.findByIdAndDelete(req.params.id);

    if (!child) {
      return res.status(404).json(collection.failed("Child Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Deleted Child Successfully", child));
  };
}

module.exports = new ChildrenController();
