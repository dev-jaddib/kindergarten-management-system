const mongoose = require("mongoose");

async function connectDB(app) {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("Connected To DB Successfully");

    if (app) {
      const PORT = process.env.PORT;
      app.listen(PORT, () => {
        console.log(`Server is Running on: http://localhost:${PORT}`);
      });
    }
  } catch (error) {
    throw new Error(`Database connection failed: ${error.message}`);
  }
}

module.exports = connectDB;

module.exports = connectDB;
