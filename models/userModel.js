const mongoose = require("mongoose");

const userSchema = mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    gender: {
      type: String,
      required: true,
      enum: ["Female", "Male"],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timeStamps: true }
);

const userModel = mongoose.model("users", userSchema);
module.exports = userModel;
