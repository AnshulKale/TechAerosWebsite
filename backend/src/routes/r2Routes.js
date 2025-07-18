import express from 'express';
import multer from 'multer'; // Add this import
import { 
  uploadFile, 
  getFileURL, 
  deleteFile, 
  listFiles, 
  getUploadSignedUrl 
} from '../controllers/r2Controller.js';
import { refreshAuth, protect } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Enhanced error handling middleware for multer
const handleMulterError = (err, req, res, next) => {
  console.error('Multer error:', err);
  
  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(400).json({ 
          message: 'File too large', 
          maxSize: '50MB',
          error: err.message 
        });
      case 'LIMIT_FIELD_VALUE':
        return res.status(400).json({ 
          message: 'Field value too large',
          error: err.message 
        });
      case 'LIMIT_UNEXPECTED_FILE':
        return res.status(400).json({ 
          message: 'Unexpected file field',
          expected: 'file',
          error: err.message 
        });
      default:
        return res.status(400).json({ 
          message: 'Upload error', 
          error: err.message 
        });
    }
  }
  
  if (err) {
    return res.status(500).json({ 
      message: 'Server error', 
      error: err.message 
    });
  }
  next();
};

// Test endpoint to verify auth
router.get('/test-auth', refreshAuth, protect, (req, res) => {
  res.json({ 
    message: 'Auth working', 
    user: {
      id: req.user._id || req.user.id,
      email: req.user.email
    }
  });
});

// ✅ Direct upload file (protected) - with enhanced error handling
router.post('/upload', refreshAuth, protect, (req, res, next) => {
  console.log('Upload endpoint hit');
  console.log('Headers:', req.headers);
  console.log('User:', req.user ? 'Authenticated' : 'Not authenticated');
  
  upload.single('file')(req, res, (err) => {
    if (err) {
      console.error('Multer processing error:', err);
      return handleMulterError(err, req, res, next);
    }
    
    console.log('File processed by multer:', {
      hasFile: !!req.file,
      body: req.body,
      fileDetails: req.file ? {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : null
    });
    
    uploadFile(req, res, next);
  });
});

// ✅ Get presigned upload URL (protected)
router.post('/get-upload-url', refreshAuth, protect, getUploadSignedUrl);

// ✅ Generate signed download URL (protected) - Updated to include storeId
router.get('/download/:storeId/:category/:filename', refreshAuth, protect, getFileURL);

// ✅ Delete file (protected) - Updated to include storeId  
router.delete('/delete/:storeId/:category/:filename', refreshAuth, protect, deleteFile);

// ✅ List all user files (protected)
router.get('/list', refreshAuth, protect, listFiles);

// Alternative route patterns for backward compatibility
router.get('/download-legacy/:category/:filename', refreshAuth, protect, (req, res) => {
  // This would need to search for the file without storeId
  res.status(400).json({ 
    message: 'Legacy route - please use /download/:storeId/:category/:filename',
    hint: 'Use /list endpoint to get file keys with storeId'
  });
});

export default router;