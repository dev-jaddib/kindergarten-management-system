const User = require("../models/User");
const hashService = require("../utils/hashService");
const jwtService = require("../utils/jwtService");
const ENUMS = require("../constants/enums");
const collection = require("../utils/collection");

// const
class UserControllers {
  signup = async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json(collection.failed("name ,email and password are required"));
    }
    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json(collection.failed("Email already exists"));
    }

    const userRole = role && ENUMS.ROLES.includes(role) ? role : ENUMS.ROLES[2]; // "parent" افتراضياً
    const hashedPassword = await hashService.hash(password);

    let user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: userRole,
    });

    user = user.toObject();
    delete user.password;

    const token = jwtService.sign({
      id: user._id,
      email: user.email,
      role: user.role,
    });

    res
      .status(201)
      .json(collection.success("Created User Successfully", { user, token }));
  };
  // تسجيل الدخول
  login = async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = email ? email.trim().toLowerCase() : "";
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res
        .status(400)
        .json(collection.failed("Invalid email or password"));
    }

    const passwordValidation = await hashService.compare(
      password,
      user.password,
    );
    if (!passwordValidation) {
      return res
        .status(400)
        .json(collection.failed("Invalid email or password"));
    }

    const token = jwtService.sign({
      id: user._id,
      email: user.email,
      role: user.role,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res
      .status(200)
      .json(
        collection.success("Logged In Successfully", { token, user: userObj }),
      );
  };

  // تسجيل الخروج
  logout = async (req, res) => {
    res.status(200).json(collection.success("Logged Out Successfully"));
  };

  // جلب جميع المستخدمين (للأدمن)
  getAll = async (req, res) => {
    const users = await User.find()
      .select("-password -__v")
      .sort({ createdAt: -1 });
    res
      .status(200)
      .json(collection.success("Fetched Data Successfully", users));
  };

  // جلب مستخدم بواسطة ID
  getById = async (req, res) => {
    const user = await User.findById(req.params.id).select(
      "-password -__v -updatedAt",
    );
    if (!user) {
      return res.status(404).json(collection.failed("User Not Found"));
    }

    res.status(200).json(collection.success("Fetched Data Successfully", user));
  };

  // بيانات الحساب الحالي
  profile = async (req, res) => {
    const user = await User.findById(req._user._id).select("-password -__v");
    if (!user) {
      return res.status(404).json(collection.failed("User Not Found"));
    }

    res.status(200).json(collection.success("Fetched Data Successfully", user));
  };
  // تعديل مستخدم بواسطة ID (للأدمن)
  update = async (req, res) => {
    const { name, email, role, password } = req.body || {};

    const existingUser = await User.findById(req.params.id);
    if (!existingUser) {
      return res.status(404).json(collection.failed("User Not Found"));
    }

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json(collection.failed("name cannot be empty"));
      }
      const cleanName = name.trim();
      const duplicateName = await User.findOne({
        name: cleanName,
        _id: { $ne: req.params.id },
      });
      if (duplicateName) {
        return res.status(400).json(collection.failed("Name already exists"));
      }
      updates.name = cleanName;
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json(collection.failed("email cannot be empty"));
      }
      const cleanEmail = email.trim().toLowerCase();
      const duplicateEmail = await User.findOne({
        email: cleanEmail,
        _id: { $ne: req.params.id },
      });
      if (duplicateEmail) {
        return res.status(400).json(collection.failed("Email already exists"));
      }
      updates.email = cleanEmail;
    }

    if (role !== undefined) {
      if (!ENUMS.ROLES.includes(role)) {
        return res.status(400).json(collection.failed("Invalid role"));
      }
      updates.role = role;
    }

    if (password !== undefined) {
      if (typeof password !== "string") {
        return res.status(400).json(collection.failed("Invalid password"));
      }
      if (password.trim() !== "") {
        updates.password = await hashService.hash(password);
      }
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select("-password -__v");

    if (!user) {
      return res.status(404).json(collection.failed("User Not Found"));
    }

    return res
      .status(200)
      .json(collection.success("Updated User Successfully", user));
  };

  // حذف مستخدم بواسطة ID (للأدمن)
  remove = async (req, res) => {
    const user = await User.findByIdAndDelete(req.params.id).select(
      "-password -__v",
    );

    if (!user) {
      return res.status(404).json(collection.failed("User Not Found"));
    }

    res
      .status(200)
      .json(collection.success("Deleted User Successfully", user));
  };
}

module.exports = new UserControllers();
