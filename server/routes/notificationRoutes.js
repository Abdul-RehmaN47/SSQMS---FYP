import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  getMyNotifications,
  markRead,
  markAllRead,
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/my", protect, getMyNotifications);
router.patch("/read/:id", protect, markRead);
router.patch("/read-all", protect, markAllRead);

export default router;
