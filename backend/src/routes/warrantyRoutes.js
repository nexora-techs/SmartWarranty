const express = require('express');
const router = express.Router();
const {
  createWarranty,
  getWarranties,
  getWarrantyById,
  updateWarranty,
  deleteWarranty,
} = require('../controllers/warrantyController');
const { protect } = require('../middleware/authMiddleware');

// All warranty routes require valid JWT authentication
router.use(protect);

router
  .route('/')
  .post(createWarranty)
  .get(getWarranties);

router
  .route('/:id')
  .get(getWarrantyById)
  .put(updateWarranty)
  .delete(deleteWarranty);

module.exports = router;
