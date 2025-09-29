const userModel = require("../models/userModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const {
  signUpTemplate,
  verificationTemplate,
  resetPasswordTemplate,
} = require("../utils/emailTemplates");
const emailSender = require("../middleware/nodemailer");

exports.signUp = async (req, res) => {
  try {
    const { fullName, email, password, gender } = req.body;

    const checkUser = await userModel.findOne({ email: email.toLowerCase() });
    if (checkUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const saltedRounds = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, saltedRounds);

    // instantiate the user model
    const user = new userModel({
      fullName,
      email: email.toLowerCase(),
      password: hashedPassword,
      gender,
    });
    const savedUser = await user.save();

    // GENERATTE A TOKEN FOR THE USER
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const link = `${req.protocol}://${req.get("host")}/users/verify/${token}`;
    console.log(link);

    // Email options for sending email
    const emailOption = {
      email: user.email,
      subject: "Graduation note",
      html: signUpTemplate(link, user.fullName),
    };

    await emailSender(emailOption);

    return res.status(201).json({
      message: "User sign up successful",
      data: savedUser,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// exports.getAll = async (req, res) => {
//   try {
//     const retrieved = await userModel.find();
//     return res.status(200).json({
//       message: "Users retrieved successfully",
//       data: retrieved,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       message: error.message,
//     });
//   }
// };
exports.verifyUser = async (req, res) => {
  const { token } = req.params;
  try {
    if (!token) {
      return res.status(400).json({
        message: "Token not found",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: "User alrady verified, please proceed to login",
      });
    }

    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      message: "User successfully verified",
    });
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(500).json({
        message: "Session expired, please resend verification",
      });
    }
    return res.status(500).json({
      message: "Error verifying user",
      error: error.message,
    });
  }
};

exports.resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }
    if (user.isVerified) {
      return res.status(400).json({
        message: "User already exists, please proceed to login",
      });
    }

    const token = jwt.sign(
      {
        email: user.email,
        id: user._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "20mins" }
    );

    const link = `${req.protocol}://${req.get("host")}/users/verify/${token}`;
    const options = {
      email: user.email,
      subject: "Reverification email",
      html: verificationTemplate(link, user.fullName),
    };
    await emailSender(options);
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // check if password corellates
    const checkPassword = await bcrypt.compare(password, user.password);
    if (!checkPassword) {
      return res.status(404).json({
        message: "Password mismatch",
      });
    }

    if (user.isVerified === false) {
      return res.status(401).json({
        message:
          "User not verified, please check your email for verification link",
      });
    }
    const token = jwt.sign(
      {
        email: user.password,
        id: user._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1hr" }
    );
    res.status(200).json({
      message: "Login successful",
      token: token,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    // Extract the usser's email from the request body
    const { email } = req.body;
    // Find user
    const user = await userModel.findOne({ email: email.toLowerCase() });
    // check if user exists
    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    // generate a token and a link
    const token = jwt.sign(
      {
        email: user.email,
        id: user._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "10mins" }
    );
    const link = `${req.protocol}://${req.get(
      "host"
    )}/users/reset/password/${token}`;

    // Create emailOptions

    const emailOptions = {
      email: user.email,
      subject: "Reset password",
      html: resetPasswordTemplate(link, user.fullName),
    };
    await emailSender(emailOptions);

    return res.status(200).json({
      message: "Request for password reset is successful",
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    // Get token from the params
    const { token } = req.params;
    // Extacting the passwords from the request body
    const { newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "Password does not match",
      });
    }
    // verify the token with jwt
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Find the user decoded
    const user = await userModel.findById(decoded.id);
    // Check if user exists in the database
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Encrypt new password
    const salt = await bcrypt.genSalt(10);
    const newHashedPassword = await bcrypt.hash(newPassword, salt);
    // update user's password to the new password
    user.password = newHashedPassword;
    await user.save();

    return res.status(200).json({
      message: "Password reset successful",
    });
  } catch (error) {
    if (error) {
      return res.status(400).json({
        message: "Link expired, request a new link",
      });
    }
    return res.status(500).json({
      message: error.message,
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    const decoded = await jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const checkPassword = await jwt.compare(oldPassword, user.password);
    if (!checkPassword) {
      return res.status(400).json({
        message: "Incorrect password",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "Password mismatch",
      });
    }

    const saltedRounds = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(saltedRounds, password);

    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(500).json({
        message: "Session timeout, please proceed to login",
      });
    }
    return res.status(500).json({
      message: error.message,
    });
  }
};

exports.getAll = async (req, res) => {
  try {
    const retreived = await userModel.find();
    return res.status(200).json({
      message: `All users successfully retrieved: ${user.length}`,
      data: retreived,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

exports.changedPassword = async (req, res) => {
  try {
    const {userId} = req.user.id
    const { oldPassword, newPassword, confirmPassword } = req.body
    const user = await userModel.findById(userId)
    if (!user) {
      return res.status(404).json({
        message: "User not found"
      })
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: 'Password mismatch'
      })
    }

    const passwordCorrect = await bcrypt.compare(oldPassword, user.password)
    if (!passwordCorrect) {
      return res.status(400).json({
        message: "Incorrect old password",
      });
    }

    const salted = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(newPassword,salted)

    user.password = hashedPassword
    await user.save()

    return res.status(200).json({
      message: 'Password successfully changed'
    })

  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
}