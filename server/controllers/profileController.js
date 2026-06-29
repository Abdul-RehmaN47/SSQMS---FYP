import User from "../models/User.js";
import bcrypt from "bcryptjs";

// GET /api/profile/me
export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password -otp -otpExpires");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/profile/me
// Students can edit: fullName, fatherName, email (re-verify), phone
// Admin can edit: fullName, email
export const updateMyProfile = async (req, res) => {
  try {
    const { fullName, fatherName, phone, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (fullName) user.fullName = fullName.trim();
    if (fatherName && user.role === "student") user.fatherName = fatherName.trim();
    if (phone !== undefined) user.phone = phone.trim();

    // Password change
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required to set a new password" });
      }
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) return res.status(400).json({ message: "Current password is incorrect" });
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }
      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();
    const updated = await User.findById(user._id).select("-password -otp -otpExpires");
    res.json({ message: "Profile updated successfully", user: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/profile/student/:id  (admin only — view any student's profile)
export const getStudentProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password -otp -otpExpires");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
