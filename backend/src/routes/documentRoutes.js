const express = require('express');
const router = express.Router();
const {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
  triggerOcr,
  confirmOcrData,
} = require('../controllers/documentController');
const { protect } = require('../middleware/authMiddleware');
const { uploadSingleFile } = require('../middleware/uploadMiddleware');

// All document routes require authentication
router.use(protect);

// Upload a document file (multipart/form-data with field name 'file')
router.post('/upload', uploadSingleFile('file'), uploadDocument);

// Document CRUD
router.get('/', getDocuments);
router.get('/:id', getDocumentById);
router.delete('/:id', deleteDocument);

// OCR / AI Integration Layer Endpoints
router.post('/:id/ocr/extract', triggerOcr);
router.post('/:id/ocr/confirm', confirmOcrData);

module.exports = router;
