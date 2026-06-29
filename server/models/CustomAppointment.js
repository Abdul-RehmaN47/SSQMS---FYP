import mongoose from "mongoose";

const customAppointmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // For alumni / passed-out students, rollNo might be old
    purpose: {
      type: String,
      enum: ["degree", "dmc", "transcript", "migration_certificate", "character_certificate", "general_query", "other"],
      required: true,
    },
    purposeDetail: {
      type: String,
      maxlength: 500,
    },
    // Student proposes up to 3 preferred slots
    preferredSlots: [
      {
        date: { type: String, required: true },   // YYYY-MM-DD
        time: { type: String, required: true },   // HH:MM
      },
    ],
    // Admin assigns the final confirmed slot
    confirmedDate: { type: String, default: null },
    confirmedTime: { type: String, default: null },
    tokenNumber: { type: Number, default: null },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "rescheduled", "completed", "cancelled"],
      default: "pending",
    },

    adminNote: { type: String, default: "" },  // reason for rejection or reschedule note

    isAlumni: {
      type: Boolean,
      default: false,
    },
    alumniRollNo: { type: String, default: "" },  // for alumni who don't have active account
    alumniName:   { type: String, default: "" },
    alumniEmail:  { type: String, default: "" },
    alumniPhone:  { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("CustomAppointment", customAppointmentSchema);
