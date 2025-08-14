import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { refreshAuth } from './middleware/authMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import attributeFieldRoutes from './routes/attributeFieldRoutes.js'; 
import storeRoutes from './routes/storeRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import seedRoutes from './routes/seedRoutes.js';
import syncRoutes from './routes/syncRoutes.js'; 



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

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/attributes', attributeFieldRoutes); // <-- USE IT
app.use('/api/stores', storeRoutes); // <-- USE IT
app.use('/api/uploads', uploadRoutes);
app.use('/api/seed', seedRoutes); 
app.use('/api/sync', syncRoutes);




export default app;