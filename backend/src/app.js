import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { refreshAuth } from './middleware/authMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import r2Routes from './routes/r2Routes.js'; // ✅ import your R2 route

const app = express();

app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(refreshAuth); // Apply the refreshAuth middleware globally

app.get('/', (req, res) => {
  res.send('API is running...');
});

// ✅ Register routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/r2', r2Routes); // ✅ mount the R2 file upload/delete/list routes

export default app;
