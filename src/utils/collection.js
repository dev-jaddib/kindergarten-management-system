class Collection {
  //حالة نجاح العملية
  success = (message, data = null) => {
    return { success: true, message, data, date: Date.now().toLocaleString() };
  };
  //حالة فشل العملية
  failed = (message, data = null) => {
    return { success: false, message, data, date: Date.now().toLocaleString() };
  };
}
module.exports = new Collection();
