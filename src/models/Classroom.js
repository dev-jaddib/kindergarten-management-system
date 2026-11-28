const mongoose = require("mongoose");

const classroomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: false,
    },
    teacherName: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  },
);
const Classroom = mongoose.model("Classroom", classroomSchema);

module.exports = Classroom;
