/**
 * Ticket Controller
 *
 * FYP Report alignment:
 *  - Booking: one ticket per student per day, generates pending ticket (§1.2.3)
 *  - Scheduling: automated, custom-slot tickets excluded (§4.3.3)
 *  - Admin actions: mark completed / late / incomplete only (§3.1.7)
 *  - Custom appointments are handled by the separate customAppointment module
 *    (§4.3.3 — "admin-controlled custom slot assignment")
 *  - "Assign Slot" and "Reschedule" on the daily schedule list are REMOVED per
 *    project requirements: scheduling is fully automated.
 */

import Ticket  from "../models/Ticket.js";
import Fine    from "../models/Fine.js";
import Notification from "../models/Notification.js";
import { runDailyScheduling, autoMarkOverdue } from "../utils/scheduler.js";

const getSlotMinutes = (serviceType) => ({
  result_card:   15,
  degree:        30,
  general_query: 10,
  custom:        30,
  fee_clearance: 15,
})[serviceType] ?? 10;

const getTodayPKT = () => {
  const now = new Date();
  const pkt = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const y = pkt.getUTCFullYear();
  const m = String(pkt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(pkt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// ── POST /api/tickets/book ─────────────────────────────────────────────────────
export const bookTicket = async (req, res) => {
  try {
    const studentId  = req.user?._id;
    const { serviceType } = req.body;

    if (!studentId) return res.status(401).json({ message: "Not authorized" });

    const validTypes = ["result_card", "degree", "general_query", "custom", "fee_clearance"];
    if (!serviceType || !validTypes.includes(serviceType)) {
      return res.status(400).json({ message: "Valid service type is required" });
    }

    // Block if unpaid fine
    const unpaidFine = await Fine.findOne({ student: studentId, status: "unpaid" });
    if (unpaidFine) {
      return res.status(400).json({
        message: "You have an unpaid fine. Please clear it before booking a new ticket.",
      });
    }

    const bookingDate = getTodayPKT();
    const existing   = await Ticket.findOne({ student: studentId, bookingDate });
    if (existing) {
      return res.status(400).json({ message: "You already have a ticket for today." });
    }

    const isCustom = serviceType === "custom";

    const ticket = await Ticket.create({
      student:          studentId,
      bookingDate,
      serviceType,
      slotMinutes:      getSlotMinutes(serviceType),
      status:           "pending",
      customSlotRequest: isCustom,
    });

    const serviceLabel = serviceType.replace(/_/g, " ");

    await Notification.create({
      user:    studentId,
      title:   "Ticket Booked",
      message: isCustom
        ? "Your custom appointment request has been submitted. The admin will assign you a specific date and time."
        : `Your ticket for "${serviceLabel}" is booked and pending scheduling. The scheduler runs daily at 2:00 PM.`,
      type: "ticket",
      link: "/student/my-tickets",
    });

    return res.status(201).json({ message: "Ticket booked successfully.", ticket });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: "You already have a ticket for today." });
    }
    return res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ── GET /api/tickets/my ───────────────────────────────────────────────────────
export const myTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .select("-__v");
    return res.json({ tickets });
  } catch (err) {
    return res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ── GET /api/tickets/today (admin) ────────────────────────────────────────────
export const todayTickets = async (req, res) => {
  try {
    const date = getTodayPKT();
    const tickets = await Ticket.find({ scheduledDate: date })
      .populate("student", "fullName rollNo email")
      .sort({ tokenNumber: 1 })
      .select("-__v");
    return res.json({ date, tickets });
  } catch (err) {
    return res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ── GET /api/tickets/all (admin) ──────────────────────────────────────────────
export const getAllTickets = async (req, res) => {
  try {
    const { status, serviceType, date, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status)      filter.status      = status;
    if (serviceType) filter.serviceType = serviceType;
    if (date)        filter.scheduledDate = date;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Ticket.countDocuments(filter);

    const tickets = await Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("student", "fullName rollNo email")
      .select("-__v");

    return res.json({
      tickets,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error.", error: err.message });
  }
};

// ── GET /api/tickets/date/:date (admin) ───────────────────────────────────────
export const getTicketsByDate = async (req, res) => {
  try {
    const tickets = await Ticket.find({ scheduledDate: req.params.date })
      .populate("student", "fullName rollNo email")
      .sort({ tokenNumber: 1 });
    res.json({ date: req.params.date, tickets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── POST /api/tickets/schedule-now (admin) ────────────────────────────────────
export const runScheduleNow = async (req, res) => {
  try {
    const overdueResult  = await autoMarkOverdue();
    const scheduleResult = await runDailyScheduling();

    return res.json({
      message:       scheduleResult.message,
      scheduled:     scheduleResult.scheduled,
      total:         scheduleResult.total,
      overdueMarked: overdueResult.marked,
    });
  } catch (err) {
    return res.status(500).json({ message: "Scheduling failed.", error: err.message });
  }
};

// ── PATCH /api/tickets/complete/:id (admin) ───────────────────────────────────
export const markCompleted = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });

    if (!["scheduled", "late"].includes(ticket.status)) {
      return res.status(400).json({
        message: `Cannot mark as completed — current status is "${ticket.status}".`,
      });
    }

    ticket.status = "completed";
    await ticket.save();

    await Notification.create({
      user:    ticket.student,
      title:   "Appointment Completed",
      message: `Your appointment (Token #${ticket.tokenNumber ?? "—"}) has been marked as completed.`,
      type:    "ticket",
      link:    "/student/my-tickets",
    });

    res.json({ message: "Marked as completed.", ticket });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── PATCH /api/tickets/late/:id (admin) ───────────────────────────────────────
export const markLate = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });

    if (ticket.status !== "scheduled") {
      return res.status(400).json({
        message: `Cannot mark as late — current status is "${ticket.status}".`,
      });
    }

    ticket.status = "late";
    await ticket.save();

    const fine = await Fine.create({
      student: ticket.student,
      ticket:  ticket._id,
      reason:  "late",
      amount:  200,
    });

    await Notification.create({
      user:    ticket.student,
      title:   "Fine Issued — Late Arrival",
      message: `A Rs. 200 fine has been issued for late arrival on Token #${ticket.tokenNumber ?? "—"}. Please pay to book new tickets.`,
      type:    "fine",
      link:    "/student/fines",
    });

    res.json({ message: "Marked late. Rs. 200 fine issued.", fine });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── PATCH /api/tickets/incomplete/:id (admin) ─────────────────────────────────
export const markIncomplete = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });

    if (ticket.status !== "scheduled") {
      return res.status(400).json({
        message: `Cannot mark as no-show — current status is "${ticket.status}".`,
      });
    }

    ticket.status = "incomplete";
    await ticket.save();

    const fine = await Fine.create({
      student: ticket.student,
      ticket:  ticket._id,
      reason:  "incomplete",
      amount:  200,
    });

    await Notification.create({
      user:    ticket.student,
      title:   "Fine Issued — No Show",
      message: `A Rs. 200 fine has been issued for missing Token #${ticket.tokenNumber ?? "—"}. Please pay to book new tickets.`,
      type:    "fine",
      link:    "/student/fines",
    });

    res.json({ message: "Marked incomplete. Rs. 200 fine issued.", fine });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── GET /api/tickets/analytics (admin) ────────────────────────────────────────
export const getAnalytics = async (req, res) => {
  try {
    const today = getTodayPKT();

    const [
      totalTickets, todayTotal, todayCompleted, pendingCount,
      totalFines,   unpaidFines,
      serviceBreakdown, statusBreakdown, fineStats,
    ] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ scheduledDate: today }),
      Ticket.countDocuments({ scheduledDate: today, status: "completed" }),
      Ticket.countDocuments({ status: "pending" }),
      Fine.countDocuments(),
      Fine.countDocuments({ status: "unpaid" }),
      Ticket.aggregate([{ $group: { _id: "$serviceType", count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $group: { _id: "$status",      count: { $sum: 1 } } }]),
      Fine.aggregate([{ $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$amount" } } }]),
    ]);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const last7Days = await Ticket.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      overview: { totalTickets, todayTotal, todayCompleted, pendingCount, totalFines, unpaidFines },
      serviceBreakdown,
      statusBreakdown,
      last7Days,
      fineStats,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};