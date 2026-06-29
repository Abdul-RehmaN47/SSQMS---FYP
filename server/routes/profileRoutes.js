import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import { getMyProfile, updateMyProfile, getStudentProfile } from "../controllers/profileController.js";

const router = express.Router();

router.get("/me", protect, getMyProfile);
router.patch("/me", protect, updateMyProfile);
router.get("/student/:id", protect, adminOnly, getStudentProfile);

export default router;
