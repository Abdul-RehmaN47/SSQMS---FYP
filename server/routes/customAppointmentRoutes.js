import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import {
  requestCustomAppointment,
  myCustomAppointments,
  cancelCustomAppointment,
  getAllCustomAppointments,
  approveCustomAppointment,
  rejectCustomAppointment,
  completeCustomAppointment,
  getCustomAppointmentStats,
} from "../controllers/customAppointmentController.js";

const router = express.Router();

// Public (alumni - no login required) + student (with login)
// Using optional protect: if token present -> req.user set, otherwise null
router.post("/request", (req, res, next) => {
  // Try to authenticate but don't fail if no token (alumni path)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return protect(req, res, next);
  }
  next(); // alumni path — no token
}, requestCustomAppointment);

// Student (must be logged in)
router.get("/my", protect, myCustomAppointments);
router.patch("/cancel/:id", protect, cancelCustomAppointment);

// Admin
router.get("/all", protect, adminOnly, getAllCustomAppointments);
router.get("/stats", protect, adminOnly, getCustomAppointmentStats);
router.patch("/approve/:id", protect, adminOnly, approveCustomAppointment);
router.patch("/reject/:id", protect, adminOnly, rejectCustomAppointment);
router.patch("/complete/:id", protect, adminOnly, completeCustomAppointment);

export default router;
