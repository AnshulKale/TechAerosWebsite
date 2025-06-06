import express from "express";
import passport from "passport";
import { registerUser, loginUser } from "../controllers/authController.js";
;

const router = express.Router();

router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));
import jwt from "jsonwebtoken";

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (req, res) => {
    // ✅ generate JWT token
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",//this means 
    });

    // ✅ redirect with only token
    res.redirect(`http://localhost:3000/home?token=${token}`);
  }
);


router.post("/register", registerUser);
router.post("/login", loginUser);


export default router;
