const express = require("express");
const authController = require("./auth.controller");
const { verifyAccessToken } = require("../../middlewares/auth.middleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);

router.get("/me", verifyAccessToken, authController.getMe);
router.put("/profile", verifyAccessToken, authController.updateProfile);
router.patch("/change-password", verifyAccessToken, authController.changePassword);

module.exports = router;