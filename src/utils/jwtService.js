require("dotenv").config();
const jwt = require("jsonwebtoken");

//توليد التوكن
class JWTService {
  get key() {
    return (
      process.env.JWT_SECRET_KEY ||
      process.env.JWT_SECRECT_KEY ||
      "default_jwt_secret_dev_key_123!"
    );
  }

  sign = (payload) => {
    return jwt.sign(payload, this.key, { expiresIn: "7d" });
  };

  verify = (token) => {
    return jwt.verify(token, this.key);
  };
}

module.exports = new JWTService();
