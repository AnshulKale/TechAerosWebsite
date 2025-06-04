import express from "express";
import cors from "cors";
const app = express()
import fileRoutes from "./routes/fileRoutes.js";
import assetsRoutes from "./routes/assetsRoutes.js";
import authRoutes from "./routes/authRoutes.js";


app.use(cors());
app.use(express.json());
app.use("/api/files", fileRoutes);
app.use("/api/assets", assetsRoutes);
app.use("/api/auth", authRoutes);

export default app;