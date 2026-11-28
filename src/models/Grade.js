const mongoose = require("mongoose");
const Enum = require("../constants/enums");

const gradeSchema = new mongoose.Schema(
  {
    childrenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Children",
      required: true,
    },
    classroomsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Classroom",
      required: true,
    },
    term: {
      type: String,
      enum:Enum.TERM,
      default: "Term 1"
    },
    subjects: {
      math: {
        type: Number,
        required: true,
        min: 0,
        max: 10,
      },
      science: {
        type: Number,
        required: true,
        min: 0,
        max: 10,
      },
      arabic: {
        type: Number,
        required: true,
        min: 0,
        max: 10,
      },
      english: {
        type: Number,
        required: true,
        min: 0,
        max: 10,
      },
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);
const Grade=mongoose.model("Grade", gradeSchema);
module.exports = Grade;