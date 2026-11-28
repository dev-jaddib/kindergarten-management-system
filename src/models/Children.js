const mongoose = require("mongoose");
const paginate=require("../plugins/paginate");

const childrenSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    usersId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    classroomsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Classroom",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  },
);
//تقسيم البيانات على صفحات=
childrenSchema.plugin(paginate);

const Children = mongoose.model("Children", childrenSchema);

module.exports = Children;
