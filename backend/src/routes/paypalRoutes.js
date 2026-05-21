// routes/paypalRoutes.js
import express from "express";
import { generateOnboardingLink, finalizeOnboarding, disconnectPayPal} from "../controllers/paypalController.js";
import { authMiddleware, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/connect",authMiddleware, protect, generateOnboardingLink);

router.post("/finalize-onboarding", authMiddleware, protect, finalizeOnboarding);

router.delete("/disconnect", authMiddleware, protect, disconnectPayPal);

export default router;
