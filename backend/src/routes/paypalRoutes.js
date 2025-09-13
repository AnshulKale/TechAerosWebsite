// routes/paypalRoutes.js
import express from "express";
import {
  generateOnboardingLink,
  finalizeOnboarding,
  captureOrder,
  disconnectPayPal,
} from "../controllers/paypalController.js";
import { protect } from "../middleware/authMiddleware.js"; // adjust path if different

const router = express.Router();

// 🔹 Generate PayPal onboarding link (seller clicks "Connect with PayPal")
router.post("/connect", protect, generateOnboardingLink);

// 🔹 Finalize onboarding (after PayPal redirects back)
router.post("/finalize-onboarding", protect, finalizeOnboarding);

// 🔹 Capture PayPal order (used after checkout approval)
router.post("/capture-order", protect, captureOrder);

// 🔹 Disconnect PayPal account
router.delete("/disconnect", protect, disconnectPayPal);

export default router;
