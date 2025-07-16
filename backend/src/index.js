import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fileRoutes from "./routes/fileRoutes.js";
import assetsRoutes from "./routes/assetsRoutes.js";
import {authRoutes} from "./routes/authRoutes.js";
import protectedRoute from './routes/protectedRoute.js';
import userRoutes from './routes/userRoutes.js';
import session from 'express-session';
import passport from "./config/passport.js";
import './config/passport.js'; // Adjust path if needed

import cookieParser from 'cookie-parser';

const app = express()
dotenv.config();

app.use(cookieParser());
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use("/api/files", fileRoutes);

app.use("/api/assets", assetsRoutes);
app.use("/auth", authRoutes);
app.use('/api', protectedRoute);
app.use('/api/user', userRoutes);

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'sessionsecret',
    resave: false,
    saveUninitialized: false,
    cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS in production
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  })
);

app.use('/api/auth', authRoutes);

app.use(passport.initialize());
app.use(passport.session());

export default app;