import express from "express";
import {
  registerUser,
  loginUser,
  verifyOTP,
  resendOTP,
  toggleStudentStatus,
  forgotPasswordRequest,
  forgotPasswordVerifyOTP,
  resetPassword,
} from "../controllers/authController.js";
import User from "../models/User.js";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";

const router = express.Router();

// ── Public ────────────────────────────────────────────────────────────────────
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/verify-otp", verifyOTP);
router.post("/resend-otp", resendOTP);

// ── Forgot Password ───────────────────────────────────────────────────────────
router.post("/forgot-password", forgotPasswordRequest);
router.post("/forgot-password/verify-otp", forgotPasswordVerifyOTP);
router.post("/forgot-password/reset", resetPassword);

// ── Admin ─────────────────────────────────────────────────────────────────────

// Get all students (admin)
router.get("/students", protect, adminOnly, async (req, res) => {
  try {
    const students = await User.find({ role: "student" })
      .select("-password -otp -otpExpires")
      .sort({ createdAt: -1 });
    res.json({ students });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Toggle active/suspended status
router.patch("/students/:id/toggle-status", protect, adminOnly, toggleStudentStatus);

export default router;