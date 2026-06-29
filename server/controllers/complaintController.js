import Complaint from "../models/Complaint.js";
import Notification from "../models/Notification.js";

// Student: Submit a complaint
export const submitComplaint = async (req, res) => {
  try {
    const { subject, category, description, priority, relatedTicket } = req.body;
    const studentId = req.user._id;

    if (!subject || !category || !description) {
      return res.status(400).json({ message: "Subject, category and description are required" });
    }

    const complaint = await Complaint.create({
      student: studentId,
      subject,
      category,
      description,
      priority: priority || "medium",
      relatedTicket: relatedTicket || null,
    });

    res.status(201).json({ message: "Complaint submitted successfully", complaint });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Student: Get my complaints
export const myComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .populate("relatedTicket", "serviceType bookingDate scheduledDate status");

    res.json({ complaints });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Student: Cancel/Delete a complaint (only if still open)
export const cancelComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) return res.status(404).json({ message: "Complaint not found" });
    if (complaint.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (complaint.status !== "open") {
      return res.status(400).json({ message: "Cannot cancel a complaint that is already being processed" });
    }

    await complaint.deleteOne();
    res.json({ message: "Complaint cancelled" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: Get all complaints with filters
export const getAllComplaints = async (req, res) => {
  try {
    const { status, category, priority, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Complaint.countDocuments(filter);

    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("student", "fullName rollNo email")
      .populate("relatedTicket", "serviceType bookingDate scheduledDate status")
      .populate("respondedBy", "fullName");

    res.json({ complaints, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: Respond to complaint
export const respondToComplaint = async (req, res) => {
  try {
    const { status, adminResponse, priority } = req.body;
    const complaint = await Complaint.findById(req.params.id).populate("student", "fullName email");

    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    if (status) complaint.status = status;
    if (adminResponse) {
      complaint.adminResponse = adminResponse;
      complaint.respondedAt = new Date();
      complaint.respondedBy = req.user._id;
    }
    if (priority) complaint.priority = priority;

    await complaint.save();

    // Create notification for student
    if (adminResponse && complaint.student) {
      await Notification.create({
        user: complaint.student._id,
        title: "Complaint Update",
        message: `Your complaint "${complaint.subject}" status has been updated to: ${complaint.status}`,
        type: "complaint",
        link: "/student/complaints",
      });
    }

    res.json({ message: "Complaint updated", complaint });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: Get complaint stats
export const getComplaintStats = async (req, res) => {
  try {
    const total = await Complaint.countDocuments();
    const open = await Complaint.countDocuments({ status: "open" });
    const inReview = await Complaint.countDocuments({ status: "in_review" });
    const resolved = await Complaint.countDocuments({ status: "resolved" });
    const rejected = await Complaint.countDocuments({ status: "rejected" });
    const high = await Complaint.countDocuments({ priority: "high" });

    res.json({ total, open, inReview, resolved, rejected, highPriority: high });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
