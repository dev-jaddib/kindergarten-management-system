const Classroom = require("../models/Classroom");
const collection = require("../utils/collection");

class ClassroomController {
  // إنشاء شعبة جديدة
  create = async (req, res) => {
    const { name, teacherName } = req.body;

    const payload = {};

    if (typeof name === "string" && name.trim() !== "") {
      payload.name = name.trim();
    }

    if (typeof teacherName === "string" && teacherName.trim() !== "") {
      payload.teacherName = teacherName.trim();
    }

    const classroom = await Classroom.create(payload);

    res
      .status(201)
      .json(collection.success("Created Classroom Successfully", classroom));
  };

  // جلب جميع الشُعب
  getAll = async (req, res) => {
    const classrooms = await Classroom.find().sort({ createdAt: -1 });

    res
      .status(200)
      .json(collection.success("Fetched Data Successfully", classrooms));
  };

  // جلب شعبة واحدة بواسطة ID
  getById = async (req, res) => {
    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json(collection.failed("Classroom Not Found"));
    }

    res
      .status(200)
      .json(collection.success("Fetched Data Successfully", classroom));
  };

  // تعديل بيانات شعبة بواسطة ID
  update = async (req, res) => {
    const { name, teacherName } = req.body;
    const updates = {};

    if (name !== undefined) {
      updates.name = typeof name === "string" ? name.trim() : name;
    }

    if (teacherName !== undefined) {
      updates.teacherName =
        typeof teacherName === "string" ? teacherName.trim() : teacherName;
    }

    const classroom = await Classroom.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true },
    );

    if (!classroom) {
      return res.status(404).json(collection.failed("Classroom Not Found"));
    }

    res
      .status(200)
      .json(collection.success("Updated Classroom Successfully", classroom));
  };

  // حذف شعبة بواسطة ID
  remove = async (req, res) => {
    const classroom = await Classroom.findByIdAndDelete(req.params.id);

    if (!classroom) {
      return res.status(404).json(collection.failed("Classroom Not Found"));
    }

    res
      .status(200)
      .json(collection.success("Deleted Classroom Successfully", classroom));
  };
}

module.exports = new ClassroomController();
