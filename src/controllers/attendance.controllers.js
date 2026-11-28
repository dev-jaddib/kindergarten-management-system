const Attendance = require("../models/Attendance");
const Children = require("../models/Children");
const Classroom = require("../models/Classroom");
const collection = require("../utils/collection");

class AttendanceController {
  // تسجيل حضور أو غياب
  create = async (req, res) => {
    const { childrenId, classroomsId, date, status } = req.body;

    if (!childrenId || !classroomsId) {
      return res
        .status(400)
        .json(collection.failed("childrenId and classroomsId are required"));
    }

    const child = await Children.findById(childrenId);
    if (!child) {
      return res.status(404).json(collection.failed("Child Not Found"));
    }

    const classroom = await Classroom.findById(classroomsId);
    if (!classroom) {
      return res.status(404).json(collection.failed("Classroom Not Found"));
    }

    if (child.classroomsId.toString() !== classroomsId.toString()) {
      return res
        .status(400)
        .json(collection.failed("The child does not belong to this classroom"));
    }

    const attendance = await Attendance.create({
      childrenId,
      classroomsId,
      date,
      status,
    });

    return res
      .status(201)
      .json(collection.success("Created Attendance Successfully", attendance));
  };

  // جلب كل سجلات الحضور بواسطة الادمن
  getAll = async (req, res) => {
    const records = await Attendance.find()
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name")
      .sort({ createdAt: -1 });

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", records));
  };

  // جلب حضور أطفال ولي الأمر فقط
  getMyAttendance = async (req, res) => {
    const myChildren = await Children.find({ usersId: req._user._id }).select(
      "_id",
    );
    const childrenIds = myChildren.map((c) => c._id);

    const records = await Attendance.find({ childrenId: { $in: childrenIds } })
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name")
      .sort({ createdAt: -1 });

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", records));
  };

  // جلب سجل واحد بالـ ID
  getById = async (req, res) => {
    const record = await Attendance.findById(req.params.id)
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name");

    if (!record) {
      return res.status(404).json(collection.failed("Attendance Not Found"));
    }

    if (req._user.role === "parent") {
      const child = await Children.findById(record.childrenId._id);
      if (!child || child.usersId.toString() !== req._user._id.toString()) {
        return res
          .status(403)
          .json(collection.failed("Forbidden - You can only view your own child's attendance"));
      }
    }

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", record));
  };

  // تعديل سجل حضور
  update = async (req, res) => {
    const { childrenId, classroomsId, date, status } = req.body;
    const updates = {};

    if (childrenId !== undefined) {
      const child = await Children.findById(childrenId);
      if (!child) {
        return res.status(404).json(collection.failed("Child Not Found"));
      }
      updates.childrenId = childrenId;
    }

    if (classroomsId !== undefined) {
      const classroom = await Classroom.findById(classroomsId);
      if (!classroom) {
        return res.status(404).json(collection.failed("Classroom Not Found"));
      }
      updates.classroomsId = classroomsId;
    }

    if (date !== undefined) updates.date = date;
    if (status !== undefined) updates.status = status;

    const record = await Attendance.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!record) {
      return res.status(404).json(collection.failed("Attendance Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Updated Attendance Successfully", record));
  };

  // حذف سجل حضور
  remove = async (req, res) => {
    const record = await Attendance.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json(collection.failed("Attendance Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Deleted Attendance Successfully", record));
  };
}

module.exports = new AttendanceController();