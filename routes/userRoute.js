const router = require("express").Router();
const {
  signUp,
  getAll,
  verifyUser,
  resendVerification,
  login,
  forgotPassword,
  resetPassword,
  changePassword,
} = require("../controller/userController");

router.post("/user", signUp);
router.get("/user", getAll);
router.get("/users/verify/:token", verifyUser);
router.post("/users/resend-verification", resendVerification);
router.post("/users/login", login);
router.post("/users/forgotPassword", forgotPassword);
router.post("/users/resetPassword/:token", resetPassword);
router.post("/users/changePassword/:token", changePassword);

module.exports = router;
