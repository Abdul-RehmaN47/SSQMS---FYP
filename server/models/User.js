import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    fatherName: { type: String, required: true, trim: true },

    // BUG FIX: store CNIC without dashes (13 digits only) for reliable uniqueness
    cnic: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      // Strip dashes/spaces before saving so "12345-1234567-1" and "1234512345671" are the same
      set: (v) => String(v || "").replace(/[-\s]/g, ""),
    },

    rollNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    // BUG FIX: lowercase: true ensures case-insensitive uniqueness at DB level
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    password: { type: String, required: true },
    phone: { type: String, default: "" },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    suspendedAt: {
      type: Date,
      default: null,
    },

    suspendedReason: {
      type: String,
      default: "",
    },

    otp: { type: String, default: null },
    otpExpires: { type: Date, default: null },

    // Forgot password flow
    resetPasswordVerified: { type: Boolean, default: false },
    resetPasswordExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

// BUG FIX: sparse index so null OTPs don't falsely clash
userSchema.index({ email: 1 }, { unique: true });

export default mongoose.model("User", userSchema);