import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  submitComplaint,
  myComplaints,
  cancelComplaint,
  getAllComplaints,
  respondToComplaint,
  getComplaintStats,
} from "../controllers/complaintController.js";
import adminOnly from "../middleware/adminMiddleware.js";

const router = express.Router();

// Student routes
router.post("/submit", protect, submitComplaint);
router.get("/my", protect, myComplaints);
router.delete("/:id", protect, cancelComplaint);

// Admin routes
router.get("/all", protect, adminOnly, getAllComplaints);
router.get("/stats", protect, adminOnly, getComplaintStats);
router.patch("/respond/:id", protect, adminOnly, respondToComplaint);

export default router;
