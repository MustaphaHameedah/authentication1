const userModel = require("../models/userModel");
const jwt = require("jsonwebtoken");

exports.authenticate = async (req, res, next) => {
  try {
    const auth = req.headerss.authorization;
    const token = auth.split(" ")[1];
    // console.log(auth);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(404).json({
        message: "Authentication failed, user not found.",
      });
    }
    req.user = decoded;

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(400).json({
        message: "Session expired, please login to continue.",
      });
    }
    return res.status(500).json({
      message: error.message,
    });
  }
};
