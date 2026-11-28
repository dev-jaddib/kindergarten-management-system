const Grade = require("../models/Grade");
const Children = require("../models/Children");
const Classroom = require("../models/Classroom");
const collection = require("../utils/collection");

class GradesController {
  // إضافة علامات طفل (للأدمن)
  create = async (req, res) => {
    const { childrenId, classroomsId, term, subjects, notes } = req.body;

    if (!childrenId || !classroomsId || !subjects) {
      return res
        .status(400)
        .json(collection.failed("childrenId, classroomsId, and subjects are required"));
    }

    const { math, science, arabic, english } = subjects;

    if (
      math === undefined ||
      science === undefined ||
      arabic === undefined ||
      english === undefined
    ) {
      return res
        .status(400)
        .json(
          collection.failed("All four subjects (math, science, arabic, english) are required")
        );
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

    const grade = await Grade.create({
      childrenId,
      classroomsId,
      term: typeof term === "string" && term.trim() ? term.trim() : "Term 1",
      subjects: {
        math: Number(math),
        science: Number(science),
        arabic: Number(arabic),
        english: Number(english),
      },
      notes: typeof notes === "string" ? notes.trim() : "",
    });

    return res
      .status(201)
      .json(collection.success("Created Grade Successfully", grade));
  };

  // جلب كل العلامات (للأدمن)
  getAll = async (req, res) => {
    const grades = await Grade.find()
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name")
      .sort({ createdAt: -1 });

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", grades));
  };

  // جلب علامات أطفال ولي الأمر فقط
  getMyGrades = async (req, res) => {
    const myChildren = await Children.find({ usersId: req._user._id }).select("_id");
    const childrenIds = myChildren.map((c) => c._id);

    const grades = await Grade.find({ childrenId: { $in: childrenIds } })
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name")
      .sort({ createdAt: -1 });

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", grades));
  };

  // جلب سجل علامات واحد بالـ ID (للأدمن)
  getById = async (req, res) => {
    const grade = await Grade.findById(req.params.id)
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name");

    if (!grade) {
      return res.status(404).json(collection.failed("Grade Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Fetched Data Successfully", grade));
  };

  // تعديل علامات طفل (للأدمن)
  update = async (req, res) => {
    const { childrenId, classroomsId, term, subjects, notes } = req.body;
    const updates = {};

    let currentGrade;
    if (childrenId !== undefined || classroomsId !== undefined || subjects) {
      currentGrade = await Grade.findById(req.params.id);
      if (!currentGrade) {
        return res.status(404).json(collection.failed("Grade Not Found"));
      }
    }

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

    if (childrenId !== undefined || classroomsId !== undefined) {
      const childId = childrenId !== undefined
        ? childrenId
        : currentGrade.childrenId;
      const classroomId = classroomsId !== undefined
        ? classroomsId
        : currentGrade.classroomsId;
      const child = await Children.findById(childId);

      if (!child) {
        return res.status(404).json(collection.failed("Child Not Found"));
      }

      if (child.classroomsId.toString() !== classroomId.toString()) {
        return res
          .status(400)
          .json(collection.failed("The child does not belong to this classroom"));
      }
    }

    if (term !== undefined && typeof term === "string") {
      updates.term = term.trim();
    }

    if (notes !== undefined && typeof notes === "string") {
      updates.notes = notes.trim();
    }

    if (subjects && typeof subjects === "object") {
      updates.subjects = {
        math:
          subjects.math !== undefined
            ? Number(subjects.math)
            : currentGrade.subjects.math,
        science:
          subjects.science !== undefined
            ? Number(subjects.science)
            : currentGrade.subjects.science,
        arabic:
          subjects.arabic !== undefined
            ? Number(subjects.arabic)
            : currentGrade.subjects.arabic,
        english:
          subjects.english !== undefined
            ? Number(subjects.english)
            : currentGrade.subjects.english,
      };
    }

    const grade = await Grade.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("childrenId", "fullName")
      .populate("classroomsId", "name");

    if (!grade) {
      return res.status(404).json(collection.failed("Grade Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Updated Grade Successfully", grade));
  };

  // حذف سجل علامات (للأدمن)
  remove = async (req, res) => {
    const grade = await Grade.findByIdAndDelete(req.params.id);

    if (!grade) {
      return res.status(404).json(collection.failed("Grade Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Deleted Grade Successfully", grade));
  };
}

module.exports = new GradesController();