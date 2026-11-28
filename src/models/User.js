const mongoose = require("mongoose");
const Enum = require("../constants/enums");
const paginate = require("../plugins/paginate");

const usersSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: Enum.ROLES,
      default: "parent",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  },
);
//تقسيم البيانات على صفحات
usersSchema.plugin(paginate);

const Users = mongoose.model("Users", usersSchema);

module.exports = Users;
