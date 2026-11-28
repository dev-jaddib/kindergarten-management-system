const bcrypt = require("bcryptjs");

class HashService {
  //تشفير كلمة المرور
  hash = async (password) => {
    try {
      return await bcrypt.hash(password, 12);
    } catch (error) {
      return error.message;
    }
  };
  //مقارنة كلمة المرور المدخلة مع كلمة المرور المخزنة
  compare = async (password, storedPassword) => {
    try {
      return await bcrypt.compare(password, storedPassword);
    } catch (error) {
      return error.message;
    }
  };
}
//تصدير نسخة واحدة لتجنب إنشاء نسخ متعددة
module.exports = new HashService();
