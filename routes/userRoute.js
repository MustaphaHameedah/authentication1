const router = require("express").Router();
const {
  signUp,
  verifyUser,
  resendVerification,
  login,
  forgotPassword,
  resetPassword,
  changePassword,
  getAll,
  changedPassword,
} = require("../controller/userController");
const { authenticate } = require("../middleware/authentication");
const { signUpValidator, loginValidator } = require("../middleware/validator");

router.post("/user", signUpValidator, signUp);
router.get("/users/verify/:token", verifyUser);
router.post("/users/resend-verification", resendVerification);
router.post("/users/login", loginValidator, login);
router.post("/users/forgotPassword", forgotPassword);
router.post("/users/resetPassword/:token", resetPassword);
router.post("/users/changePassword/:token", changePassword);
router.get("/users", authenticate, getAll);
router.post("/users", authenticate, changedPassword);

module.exports = router;
