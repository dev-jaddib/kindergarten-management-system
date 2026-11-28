require("dotenv").config();
const User = require("../models/User");
const connectDB = require("../utils/connectDB");
const hashService = require("../utils/hashService");

const createAdmin = async () => {
  await connectDB();

  const admin = await User.findOne({ role: "admin" });

  if (admin) throw new Error("Admin is already exist");

  const data = {
    name: process.env.ADMIN_NAME,
    password: process.env.ADMIN_PASSWORD,
    email: process.env.ADMIN_EMAIL,
    role: "admin",
  };

  data.password = await hashService.hash(data.password);

  await User.create(data);
};

createAdmin()
  .then((res) => {
    console.log("Created Admin Successfully");
    process.exit(0);
  })
  .catch((err) => {
    console.log("Error in Created Admin:", err.message);
    process.exit(1);
  });
