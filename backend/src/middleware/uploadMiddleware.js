import multer from 'multer';

const storage = multer.memoryStorage();

export const upload = multer({ 
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    fieldSize: 50 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    // Add file validation if needed
    cb(null, true);
  }
});

// Alternative: Try diskStorage if memoryStorage fails
export const uploadDisk = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, './uploads/temp'); // Make sure this directory exists
    },
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + file.originalname);
    }
  }),
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});