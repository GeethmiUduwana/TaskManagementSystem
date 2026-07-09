import express from 'express';
import {
  exportToExcel,
  exportToCsv,
  exportToPdf,
} from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/excel', protect, exportToExcel);
router.get('/csv', protect, exportToCsv);
router.get('/pdf', protect, exportToPdf);

export default router;
