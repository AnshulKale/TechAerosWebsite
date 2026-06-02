// routes/paypalRoutes.js
import express from "express";
import { generateOnboardingLink, finalizeOnboarding, disconnectPayPal } from "../controllers/paypalController.js";
import { handlePayPalWebhook } from "../controllers/webhookController.js";
import { authMiddleware, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// ── Seller onboarding (authenticated) ────────────────────────────────────────
router.post("/connect", authMiddleware, protect, generateOnboardingLink);
router.post("/finalize-onboarding", authMiddleware, protect, finalizeOnboarding);
router.delete("/disconnect", authMiddleware, protect, disconnectPayPal);

// ── PayPal webhook (no user auth — PayPal calls this directly) ────────────────
// This must NOT use `protect` — PayPal has no user session.
// authMiddleware is applied globally in app.js but it only *attaches* req.user
// and doesn't block unauthenticated requests, so this route is safe as-is.
router.post("/webhook", handlePayPalWebhook);

export default router;
