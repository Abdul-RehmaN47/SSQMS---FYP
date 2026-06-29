import CustomAppointment from "../models/CustomAppointment.js";
import Notification from "../models/Notification.js";
import sendEmail from "../utils/sendEmail.js";

// ─── STUDENT / ALUMNI ─────────────────────────────────────────────────────────

// POST /api/custom-appointments/request
// Both logged-in students AND alumni (no account) can request
export const requestCustomAppointment = async (req, res) => {
  try {
    const {
      purpose, purposeDetail, preferredSlots,
      // alumni fields (only if not logged-in)
      isAlumni, alumniRollNo, alumniName, alumniEmail, alumniPhone,
    } = req.body;

    if (!purpose) return res.status(400).json({ message: "Purpose is required" });
    if (!preferredSlots || preferredSlots.length === 0) {
      return res.status(400).json({ message: "At least one preferred slot is required" });
    }
    if (preferredSlots.length > 3) {
      return res.status(400).json({ message: "Maximum 3 preferred slots allowed" });
    }

    // Validate slot format
    for (const slot of preferredSlots) {
      if (!slot.date || !slot.time) {
        return res.status(400).json({ message: "Each slot must have a date and time" });
      }
    }

    const apptData = {
      purpose,
      purposeDetail: purposeDetail || "",
      preferredSlots,
      isAlumni: isAlumni || false,
    };

    if (req.user) {
      // Logged-in student
      apptData.student = req.user._id;
    } else {
      // Alumni path — we need alumni fields
      if (!alumniName || !alumniEmail || !alumniRollNo) {
        return res.status(400).json({ message: "Alumni name, email, and roll number are required" });
      }
      apptData.isAlumni = true;
      apptData.alumniRollNo = alumniRollNo;
      apptData.alumniName = alumniName;
      apptData.alumniEmail = alumniEmail;
      apptData.alumniPhone = alumniPhone || "";
      // Create a dummy ObjectId reference — alumni don't have user accounts
      // We'll store null for student and rely on alumni fields
      apptData.student = null;
    }

    const appt = await CustomAppointment.create(apptData);

    // If logged-in student, notify
    if (req.user) {
      await Notification.create({
        user: req.user._id,
        title: "Custom Appointment Requested",
        message: `Your custom appointment request for "${purpose.replace(/_/g, " ")}" has been submitted. Admin will confirm shortly.`,
        type: "schedule",
        link: "/student/custom-appointments",
      });
    }

    // If alumni, send email confirmation
    if (!req.user && alumniEmail) {
      await sendEmail(
        alumniEmail,
        "Custom Appointment Request Received — Smart Queue System",
        `Dear ${alumniName},\n\nYour appointment request for "${purpose.replace(/_/g, " ")}" has been received.\n\nYour preferred slots:\n${preferredSlots.map((s, i) => `  ${i + 1}. ${s.date} at ${s.time}`).join("\n")}\n\nAdmin will review and confirm a slot. You will receive a confirmation email.\n\nThank you,\nSmart Student Queue System`
      ).catch(() => {}); // non-blocking
    }

    res.status(201).json({ message: "Custom appointment request submitted", appointment: appt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/custom-appointments/my  (logged-in student)
export const myCustomAppointments = async (req, res) => {
  try {
    const appts = await CustomAppointment.find({ student: req.user._id })
      .sort({ createdAt: -1 });
    res.json({ appointments: appts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/custom-appointments/:id  (student cancels their own pending request)
export const cancelCustomAppointment = async (req, res) => {
  try {
    const appt = await CustomAppointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
    if (appt.student?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (!["pending", "rescheduled"].includes(appt.status)) {
      return res.status(400).json({ message: "Only pending/rescheduled appointments can be cancelled" });
    }
    appt.status = "cancelled";
    await appt.save();
    res.json({ message: "Appointment cancelled" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── ADMIN ────────────────────────────────────────────────────────────────────

// GET /api/custom-appointments/all  (admin)
export const getAllCustomAppointments = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await CustomAppointment.countDocuments(filter);
    const appts = await CustomAppointment.find(filter)
      .populate("student", "fullName rollNo email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({ appointments: appts, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/custom-appointments/approve/:id  (admin approves + assigns confirmed slot)
export const approveCustomAppointment = async (req, res) => {
  try {
    const { confirmedDate, confirmedTime, tokenNumber, adminNote } = req.body;
    if (!confirmedDate || !confirmedTime) {
      return res.status(400).json({ message: "Confirmed date and time are required" });
    }

    const appt = await CustomAppointment.findById(req.params.id).populate("student", "fullName email");
    if (!appt) return res.status(404).json({ message: "Appointment not found" });

    appt.confirmedDate = confirmedDate;
    appt.confirmedTime = confirmedTime;
    appt.tokenNumber = tokenNumber || null;
    appt.adminNote = adminNote || "";
    appt.status = "approved";
    await appt.save();

    // Notify logged-in student
    if (appt.student) {
      await Notification.create({
        user: appt.student._id,
        title: "Custom Appointment Approved ✓",
        message: `Your appointment for "${appt.purpose.replace(/_/g, " ")}" is confirmed on ${confirmedDate} at ${confirmedTime}.${tokenNumber ? ` Token #${tokenNumber}` : ""}`,
        type: "schedule",
        link: "/student/custom-appointments",
      });

      // Email notification
      await sendEmail(
        appt.student.email,
        "Custom Appointment Confirmed — Smart Queue System",
        `Dear ${appt.student.fullName},\n\nYour custom appointment has been approved!\n\n━━━━━━━━━━━━━━━━━━━━━━━━━\n  Purpose : ${appt.purpose.replace(/_/g, " ")}\n  Date    : ${confirmedDate}\n  Time    : ${confirmedTime}${tokenNumber ? `\n  Token   : #${tokenNumber}` : ""}\n━━━━━━━━━━━━━━━━━━━━━━━━━\n${adminNote ? `\nNote from admin: ${adminNote}` : ""}\n\nPlease arrive on time.\n\nThank you,\nSmart Student Queue System`
      ).catch(() => {});
    }

    // Email alumni
    if (appt.isAlumni && appt.alumniEmail) {
      await sendEmail(
        appt.alumniEmail,
        "Custom Appointment Confirmed — Smart Queue System",
        `Dear ${appt.alumniName},\n\nYour custom appointment has been approved!\n\n━━━━━━━━━━━━━━━━━━━━━━━━━\n  Purpose : ${appt.purpose.replace(/_/g, " ")}\n  Date    : ${confirmedDate}\n  Time    : ${confirmedTime}${tokenNumber ? `\n  Token   : #${tokenNumber}` : ""}\n━━━━━━━━━━━━━━━━━━━━━━━━━\n${adminNote ? `\nNote from admin: ${adminNote}` : ""}\n\nPlease bring your original documents.\n\nThank you,\nSmart Student Queue System`
      ).catch(() => {});
    }

    res.json({ message: "Appointment approved and student notified", appointment: appt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/custom-appointments/reject/:id  (admin rejects)
export const rejectCustomAppointment = async (req, res) => {
  try {
    const { adminNote } = req.body;
    const appt = await CustomAppointment.findById(req.params.id).populate("student", "fullName email");
    if (!appt) return res.status(404).json({ message: "Appointment not found" });

    appt.status = "rejected";
    appt.adminNote = adminNote || "";
    await appt.save();

    if (appt.student) {
      await Notification.create({
        user: appt.student._id,
        title: "Custom Appointment Rejected",
        message: `Your appointment request for "${appt.purpose.replace(/_/g, " ")}" was not approved.${adminNote ? ` Reason: ${adminNote}` : ""}`,
        type: "schedule",
        link: "/student/custom-appointments",
      });
    }

    if (appt.isAlumni && appt.alumniEmail) {
      await sendEmail(
        appt.alumniEmail,
        "Custom Appointment Update — Smart Queue System",
        `Dear ${appt.alumniName},\n\nUnfortunately your appointment request for "${appt.purpose.replace(/_/g, " ")}" could not be approved at this time.${adminNote ? `\n\nReason: ${adminNote}` : ""}\n\nYou may submit a new request with different preferred slots.\n\nThank you,\nSmart Student Queue System`
      ).catch(() => {});
    }

    res.json({ message: "Appointment rejected" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/custom-appointments/complete/:id  (admin marks as done)
export const completeCustomAppointment = async (req, res) => {
  try {
    const appt = await CustomAppointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
    appt.status = "completed";
    await appt.save();
    if (appt.student) {
      await Notification.create({
        user: appt.student,
        title: "Custom Appointment Completed",
        message: `Your custom appointment for "${appt.purpose.replace(/_/g, " ")}" has been marked as completed.`,
        type: "schedule",
        link: "/student/custom-appointments",
      });
    }
    res.json({ message: "Marked as completed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/custom-appointments/stats  (admin)
export const getCustomAppointmentStats = async (req, res) => {
  try {
    const total = await CustomAppointment.countDocuments();
    const pending = await CustomAppointment.countDocuments({ status: "pending" });
    const approved = await CustomAppointment.countDocuments({ status: "approved" });
    const rejected = await CustomAppointment.countDocuments({ status: "rejected" });
    const completed = await CustomAppointment.countDocuments({ status: "completed" });
    const alumni = await CustomAppointment.countDocuments({ isAlumni: true });

    const byPurpose = await CustomAppointment.aggregate([
      { $group: { _id: "$purpose", count: { $sum: 1 } } },
    ]);

    res.json({ total, pending, approved, rejected, completed, alumni, byPurpose });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
