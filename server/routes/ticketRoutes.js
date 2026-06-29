import express from "express";
import protect   from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import {
  bookTicket,
  myTickets,
  todayTickets,
  getAllTickets,
  getTicketsByDate,
  runScheduleNow,
  markCompleted,
  markLate,
  markIncomplete,
  getAnalytics,
} from "../controllers/ticketController.js";

const router = express.Router();

// ── Student ───────────────────────────────────────────────────────────────────
router.post("/book", protect, bookTicket);
router.get("/my",   protect, myTickets);

// ── Admin — views ─────────────────────────────────────────────────────────────
router.get("/today",        protect, adminOnly, todayTickets);
router.get("/all",          protect, adminOnly, getAllTickets);
router.get("/analytics",    protect, adminOnly, getAnalytics);
router.get("/date/:date",   protect, adminOnly, getTicketsByDate);
router.post("/schedule-now", protect, adminOnly, runScheduleNow);

// ── Admin — status actions ────────────────────────────────────────────────────
// Only these three actions exist per the FYP report (§3.1.7):
//   "Administrators can mark tickets as completed, late, or incomplete."
// assignCustomSlot and reschedule are NOT routed here;
// custom appointments are handled by the customAppointment module.
router.patch("/complete/:id",   protect, adminOnly, markCompleted);
router.patch("/late/:id",       protect, adminOnly, markLate);
router.patch("/incomplete/:id", protect, adminOnly, markIncomplete);

export default router;