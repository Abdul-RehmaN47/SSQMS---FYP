import User from "../models/User.js";
import bcrypt from "bcryptjs";
import generateToken from "../utils/generateToken.js";
import sendEmail from "../utils/sendEmail.js";

// ── Helpers ────────────────────────────────────────────────────────────────────
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

/** Normalise CNIC: strip dashes/spaces and return 13-digit string or null */
const normaliseCNIC = (raw) => {
  const cleaned = String(raw || "").replace(/[-\s]/g, "");
  return /^\d{13}$/.test(cleaned) ? cleaned : null;
};

/** Basic email format check */
const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());

// ── REGISTER ───────────────────────────────────────────────────────────────────
export const registerUser = async (req, res) => {
  try {
    const { fullName, fatherName, cnic, rollNo, email, password, confirmPassword } = req.body;

    // ── 1. Required-field guard ────────────────────────────────────────────────
    if (!fullName || !fatherName || !cnic || !rollNo || !email || !password || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // ── 2. Email format validation (server-side) ───────────────────────────────
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Invalid email address format" });
    }

    // ── 3. CNIC format validation ──────────────────────────────────────────────
    const cleanedCNIC = normaliseCNIC(cnic);
    if (!cleanedCNIC) {
      return res.status(400).json({ message: "CNIC must be exactly 13 digits (e.g. 12345-1234567-1)" });
    }

    // ── 4. Password match ─────────────────────────────────────────────────────
    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    // ── 5. Password strength (minimum 8 chars) ────────────────────────────────
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRollNo = rollNo.trim().toLowerCase();

    // ── 6. Duplicate check ────────────────────────────────────────────────────
    // BUG FIX: If a user registered but never verified OTP, they're stuck.
    // Allow them to re-register (overwrite the unverified record) so they can
    // receive a fresh OTP.  Verified / active accounts always block re-use.
    const existingByEmail = await User.findOne({ email: normalizedEmail });
    if (existingByEmail) {
      if (existingByEmail.isVerified) {
        return res.status(400).json({ message: "An account with this email already exists" });
      }
      // Unverified stale record — delete it so we create a fresh one
      await User.deleteOne({ _id: existingByEmail._id });
    }

    const existingByRollNo = await User.findOne({ rollNo: normalizedRollNo });
    if (existingByRollNo) {
      if (existingByRollNo.isVerified) {
        return res.status(400).json({ message: "An account with this roll number already exists" });
      }
      await User.deleteOne({ _id: existingByRollNo._id });
    }

    const existingByCNIC = await User.findOne({ cnic: cleanedCNIC });
    if (existingByCNIC) {
      if (existingByCNIC.isVerified) {
        return res.status(400).json({ message: "An account with this CNIC already exists" });
      }
      await User.deleteOne({ _id: existingByCNIC._id });
    }

    // ── 7. Create user ────────────────────────────────────────────────────────
    const hashedPassword = await bcrypt.hash(password, 12); // bcrypt cost 12
    const otp = generateOTP();

    const user = await User.create({
      fullName: fullName.trim(),
      fatherName: fatherName.trim(),
      cnic: cleanedCNIC,
      rollNo: normalizedRollNo,
      email: normalizedEmail,
      password: hashedPassword,
      otp,
      otpExpires: Date.now() + 10 * 60 * 1000, // 10 minutes
    });

    await sendEmail(
      normalizedEmail,
      "Your OTP Code — Smart Student Queue System",
      `Dear ${user.fullName},\n\nYour OTP code is: ${otp}\n\nIt will expire in 10 minutes.\n\nIf you did not request this, please ignore this email.\n\nThank you,\nSmart Student Queue System`
    );

    res.status(201).json({
      message: "Registration successful. OTP sent to your email.",
      email: user.email,
    });
  } catch (error) {
    // Mongo duplicate-key safety net (race condition between the two requests)
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || "field";
      return res.status(400).json({ message: `An account with this ${field} already exists` });
    }
    res.status(500).json({ message: error.message });
  }
};

// ── VERIFY OTP ─────────────────────────────────────────────────────────────────
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(400).json({ message: "User not found" });

    // BUG FIX: check expiry BEFORE comparing OTP (clearer error message)
    if (!user.otp || !user.otpExpires) {
      return res.status(400).json({ message: "No OTP found. Please request a new one." });
    }

    if (user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }

    if (user.otp !== String(otp).trim()) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    res.json({ message: "Account verified successfully. You can now log in." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── RESEND OTP ─────────────────────────────────────────────────────────────────
export const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(400).json({ message: "User not found" });

    if (user.isVerified) {
      return res.status(400).json({ message: "Account is already verified" });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000;
    await user.save();

    await sendEmail(
      user.email,
      "Resent OTP Code — Smart Student Queue System",
      `Dear ${user.fullName},\n\nYour new OTP is: ${otp}\n\nIt expires in 10 minutes.\n\nThank you,\nSmart Student Queue System`
    );

    res.json({ message: "OTP resent successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── LOGIN ──────────────────────────────────────────────────────────────────────
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // BUG FIX: validate email format on login too
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Invalid email address format" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    // BUG FIX: return same generic message for non-existent user (security)
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isVerified) {
      return res.status(401).json({
        message: "Please verify your account first. Check your email for the OTP.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: user.suspendedReason
          ? `Your account has been deactivated. Reason: ${user.suspendedReason}`
          : "Your account has been deactivated. Please contact admin.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── TOGGLE STUDENT STATUS (admin) ──────────────────────────────────────────────
export const toggleStudentStatus = async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "Student not found" });
    if (user.role === "admin") {
      return res.status(400).json({ message: "Cannot deactivate an admin account" });
    }

    user.isActive = !user.isActive;

    if (!user.isActive) {
      user.suspendedAt = new Date();
      user.suspendedReason = reason || "";
    } else {
      user.suspendedAt = null;
      user.suspendedReason = "";
    }

    await user.save();

    res.json({
      message: user.isActive ? "Student account reactivated" : "Student account deactivated",
      isActive: user.isActive,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── FORGOT PASSWORD — Step 1: Send OTP ────────────────────────────────────────
export const forgotPasswordRequest = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });
    if (!isValidEmail(email)) return res.status(400).json({ message: "Invalid email address format" });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    // Security: always return same message so attackers can't enumerate emails
    if (!user || !user.isVerified) {
      return res.json({ message: "If this email is registered, an OTP has been sent." });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    await sendEmail(
      user.email,
      "Password Reset OTP — Smart Student Queue System",
      `Dear ${user.fullName},\n\nYour OTP for password reset is: ${otp}\n\nIt will expire in 10 minutes.\n\nIf you did not request this, please ignore this email.\n\nThank you,\nSmart Student Queue System`
    );

    res.json({ message: "If this email is registered, an OTP has been sent." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── FORGOT PASSWORD — Step 2: Verify OTP ─────────────────────────────────────
export const forgotPasswordVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required" });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(400).json({ message: "Invalid OTP or email" });

    if (!user.otp || !user.otpExpires) {
      return res.status(400).json({ message: "No OTP found. Please request a new one." });
    }
    if (user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }
    if (user.otp !== String(otp).trim()) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    // OTP verified — clear it and send success (password reset happens in next step)
    user.otp = null;
    user.otpExpires = null;
    user.resetPasswordVerified = true; // temporary flag
    user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 min window to set new password
    await user.save();

    res.json({ message: "OTP verified. You can now set your new password." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── FORGOT PASSWORD — Step 3: Reset Password ─────────────────────────────────
export const resetPassword = async (req, res) => {
  try {
    const { email, newPassword, confirmPassword } = req.body;
    if (!email || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(400).json({ message: "User not found" });

    if (!user.resetPasswordVerified || !user.resetPasswordExpires) {
      return res.status(400).json({ message: "Please verify OTP first" });
    }
    if (user.resetPasswordExpires < Date.now()) {
      user.resetPasswordVerified = false;
      user.resetPasswordExpires = null;
      await user.save();
      return res.status(400).json({ message: "Session expired. Please start over." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.resetPasswordVerified = false;
    user.resetPasswordExpires = null;
    await user.save();

    res.json({ message: "Password reset successfully. You can now log in." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};