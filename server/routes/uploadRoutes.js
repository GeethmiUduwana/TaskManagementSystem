import express from 'express';
import multer from 'multer';
import path from 'path';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Configure storage engine
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, './uploads/');
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    const basename = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `${basename}-${Date.now()}${ext}`);
  },
});

// Validate file types
const checkFileType = (file, cb) => {
  const filetypes = /jpg|jpeg|png|pdf|doc|docx|xls|xlsx|zip/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only images, PDFs, Word, Excel, and ZIP files are allowed!'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

// @desc    Upload file attachment
// @route   POST /api/upload
// @access  Private
router.post('/', protect, upload.single('attachment'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please upload a file' });
  }

  // Normalize path format for URL (replace backslashes with slashes if on Windows)
  const normalizedPath = req.file.path.replace(/\\/g, '/');

  res.json({
    success: true,
    fileUrl: `/${normalizedPath}`,
    fileName: req.file.originalname,
  });
});

export default router;
