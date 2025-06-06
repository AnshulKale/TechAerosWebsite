import express from "express";
import passport from "passport";
import { registerUser, loginUser } from "../controllers/authController.js";

const router = express.Router();

router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));
import jwt from "jsonwebtoken";

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (req, res) => {
    // ✅ generate JWT token
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });

    // ✅ redirect with only token
    res.redirect(`http://localhost:3000/dashboard?token=${token}`);
  }
);

router.post("/register", registerUser);
router.post("/login", loginUser);

//change the redirect url -> which is currenlty ->http://localhost:3000/dashboard?user=%7B%22_id%22%3A%2268407389fdeded9929119bc4%22%2C%22name%22%3A%22Mauli%22%2C%22email%22%3A%22mdudhat2024%40gmail.com%22%2C%22googleId%22%3A%22108781826959660559333%22%2C%22createdAt%22%3A%222025-06-04T16%3A25%3A46.008Z%22%2C%22__v%22%3A0%7D

//connect login to frontend

export default router;
