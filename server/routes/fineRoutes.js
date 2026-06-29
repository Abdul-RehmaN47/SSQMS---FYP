import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import {
  myFines,
  payFine,
  initiatePayment,
  verifyPayment,
  getPaymentMode,
  getAllFines,
  waiveFine,
  getFineStats,
} from "../controllers/fineController.js";

const router = express.Router();

// ── Student ───────────────────────────────────────────────────────────────────
router.get("/my", protect, myFines);
router.get("/payment-mode", protect, getPaymentMode);

// Unified payment flow (works in both demo and real mode)
router.post("/initiate-payment/:id", protect, initiatePayment);
router.post("/verify-payment/:id", protect, verifyPayment);

// Manual/cash fallback
router.post("/pay/:id", protect, payFine);

// ── Admin ─────────────────────────────────────────────────────────────────────
router.get("/all", protect, adminOnly, getAllFines);
router.get("/stats", protect, adminOnly, getFineStats);
router.patch("/waive/:id", protect, adminOnly, waiveFine);

export default router;