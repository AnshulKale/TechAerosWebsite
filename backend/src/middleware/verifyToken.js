import jwt from 'jsonwebtoken';
import User from '../models/userModel.js'; // adjust path

export const verifyToken = async (req, res, next) => {
  const r2Token = req.headers['x-r2-token'];
  const authHeader = req.headers.authorization;

  // ✅ Allow if x-r2-token matches
  if (r2Token && r2Token === process.env.R2_TOKEN_VALUE) {
    req.user = { role: "r2_service" }; // Optional: attach dummy user info
    return next();
  }

  // ✅ Allow if JWT is valid
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select("-password");
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      req.user = user;
      return next();
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  }

  // ❌ If neither valid R2 token nor JWT
  return res.status(401).json({ message: "Unauthorized" });
};
