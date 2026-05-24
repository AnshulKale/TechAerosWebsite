import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

const app = express();
app.use(cors({
  origin: process.env.FRONTEND_URL, // <-- THIS IS THE CHANGE
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true
}));

import { authMiddleware } from './middleware/authMiddleware.js';


import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import attributeFieldRoutes from './routes/attributeFieldRoutes.js'; 
import storeRoutes from './routes/storeRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import seedRoutes from './routes/seedRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import paypalRoutes from './routes/paypalRoutes.js'
import payoutRoutes from './routes/payoutsRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import licenseRoutes from './routes/licenseRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import robloxRoutes from './routes/robloxRoutes.js';


console.log(`[CORS] Allowed Origin: ${process.env.FRONTEND_URL}`);



app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use((req, res, next) => {
  console.log(`[SERVER LOG] Received Request: ${req.method} ${req.originalUrl}`);
  next();
});

app.use(authMiddleware); // Apply the refreshAuth middleware globally

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.use('/api/auth', authRoutes);
app.use('/api', assetRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/attributes', attributeFieldRoutes);
app.use('/api/stores', storeRoutes); 
app.use('/api/uploads', uploadRoutes);
app.use('/api/seed', seedRoutes); 
app.use('/api/analytics', analyticsRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/paypal', paypalRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/licenses', licenseRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/roblox', robloxRoutes);

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  // Log all 500s — without this, errors are silent in Render's log stream.
  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} → ${statusCode}: ${err.message}`);
    if (err.stack) console.error(err.stack);
  }
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
});


export default app;