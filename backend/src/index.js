import express from "express";
import cors from "cors";
import session from "express-session";
import passport from "passport";


const app = express()
import fileRoutes from "./routes/fileRoutes.js";
import assetsRoutes from "./routes/assetsRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import passportConfig from "./middleware/Passport.js";



app.use(cors());
app.use(express.json());
app.use(
    session({
      secret: process.env.JWT_SECRET,
      resave: false,
      saveUninitialized: false,
    })
  );
  
app.use(passport.initialize());
app.use(passport.session());
  
app.use("/api/files", fileRoutes);
app.use("/api/assets", assetsRoutes);
app.use("/api/auth", authRoutes);

export default app;