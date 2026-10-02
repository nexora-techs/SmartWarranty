const express = require('express');
const router = express.Router();
const {
  createService,
  getServices,
  getProductServices,
  getServiceById,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');

// All service history routes require valid JWT authentication
router.use(protect);

router
  .route('/')
  .post(createService)
  .get(getServices);

// Explicit product service history endpoint
router.get('/product/:productId', getProductServices);

router
  .route('/:id')
  .get(getServiceById)
  .put(updateService)
  .delete(deleteService);

module.exports = router;
