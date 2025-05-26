// routes/upload.js
const express = require('express');
const multer = require('multer');
const r2 = require('../utils/r2');
const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post('/upload', upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).send('No file uploaded.');

  const params = {
    Bucket: process.env.R2_BUCKET,
    Key: file.originalname,
    Body: file.buffer,
    ContentType: file.mimetype,
  };

  try {
    await r2.putObject(params).promise();
    res.status(200).send(`File uploaded: ${file.originalname}`);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).send('Upload failed');
  }
});

module.exports = router;
