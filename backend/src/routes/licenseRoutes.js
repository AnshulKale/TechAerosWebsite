import express from 'express';
const router = express.Router();
import { getLicenses } from '../controllers/licenseController.js';

router.get('/', getLicenses);

export default router;