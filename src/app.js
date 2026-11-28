require("dotenv").config();
const express = require("express");
const connectDB = require("./utils/connectDb");
const app = express();

//middlewares
const morgan = require("morgan");
const error = require("./middlewares/error");
const notFound = require("./middlewares/notFound");
const VARS = require("./constants/vars");

const cors = require("cors");
app.use(cors());

//pre middlewares
app.use(express.json());
app.use(morgan("dev"));

//routes
app.use("/health", require("./routes/health.routes"));
app.use(VARS.API_BASE_V1("users"), require("./routes/user.routes"));
app.use(VARS.API_BASE_V1("classrooms"), require("./routes/classrooms.routes"));
app.use(VARS.API_BASE_V1("children"), require("./routes/children.routes"));
app.use(VARS.API_BASE_V1("attendance"), require("./routes/attendance.routes"));
app.use(VARS.API_BASE_V1("grades"), require("./routes/grade.routes"));

//post middlewares
app.use(error);
app.use(notFound);

//الاتصال بقاعدة البيانات
connectDB(app);
