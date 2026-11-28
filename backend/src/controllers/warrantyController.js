const mongoose = require('mongoose');
const { Warranty } = require('../models/Warranty');
const { Product } = require('../models/Product');
const { calculateEndDate, determineWarrantyStatus } = require('../utils/dateUtils');

/**
 * @desc    Create a warranty for a product
 * @route   POST /api/warranties
 * @access  Private
 */
const createWarranty = async (req, res, next) => {
  try {
    const {
      productId,
      warrantyStartDate,
      warrantyEndDate,
      warrantyDuration,
      warrantyType,
      termsAndConditions,
      notes,
    } = req.body;

    // Validate productId format
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid product ID',
      });
    }

    // Verify product exists and belongs to the authenticated user
    const product = await Product.findOne({
      _id: productId,
      userId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or does not belong to you',
      });
    }

    if (!warrantyStartDate) {
      return res.status(400).json({
        success: false,
        message: 'Warranty start date is required',
      });
    }

    const startDate = new Date(warrantyStartDate);
    if (isNaN(startDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warranty start date format',
      });
    }

    // Compute end date if not explicitly passed
    let endDate;
    if (warrantyEndDate) {
      endDate = new Date(warrantyEndDate);
      if (isNaN(endDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid warranty end date format',
        });
      }
    } else {
      const duration = parseInt(warrantyDuration, 10) || 12;
      endDate = calculateEndDate(startDate, duration);
    }

    // Determine status according to date logic
    const status = determineWarrantyStatus(endDate);

    const warranty = await Warranty.create({
      userId: req.user._id,
      productId,
      warrantyStartDate: startDate,
      warrantyEndDate: endDate,
      warrantyDuration: warrantyDuration || 12,
      warrantyType: warrantyType || 'Standard Manufacturer',
      status,
      termsAndConditions: termsAndConditions || '',
      notes: notes || '',
    });

    const populatedWarranty = await Warranty.findById(warranty._id).populate(
      'productId',
      'productName brand category modelNumber serialNumber purchasePrice purchaseDate seller'
    );

    res.status(201).json({
      success: true,
      message: 'Warranty created successfully',
      data: populatedWarranty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all warranties for logged-in user with status filtering & pagination
 * @route   GET /api/warranties
 * @access  Private
 */
const getWarranties = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };

    // Status filter (active, expiring, expired)
    if (req.query.status) {
      const statusInput = req.query.status.toLowerCase().trim();
      if (statusInput === 'active') {
        filter.status = 'ACTIVE';
      } else if (statusInput === 'expiring' || statusInput === 'expiring_soon') {
        filter.status = 'EXPIRING_SOON';
      } else if (statusInput === 'expired') {
        filter.status = 'EXPIRED';
      }
    }

    // Filter by specific product
    if (req.query.productId && mongoose.Types.ObjectId.isValid(req.query.productId)) {
      filter.productId = req.query.productId;
    }

    const total = await Warranty.countDocuments(filter);
    const warranties = await Warranty.find(filter)
      .populate('productId', 'productName brand category modelNumber serialNumber purchasePrice purchaseDate seller')
      .sort({ warrantyEndDate: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: warranties.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      data: warranties,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single warranty by ID (IDOR Protected)
 * @route   GET /api/warranties/:id
 * @access  Private
 */
const getWarrantyById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warranty ID format',
      });
    }

    const warranty = await Warranty.findOne({
      _id: id,
      userId: req.user._id,
    }).populate('productId', 'productName brand category modelNumber serialNumber purchaseDate purchasePrice seller');

    if (!warranty) {
      return res.status(404).json({
        success: false,
        message: 'Warranty not found',
      });
    }

    res.status(200).json({
      success: true,
      data: warranty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update warranty details
 * @route   PUT /api/warranties/:id
 * @access  Private
 */
const updateWarranty = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warranty ID format',
      });
    }

    const warranty = await Warranty.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!warranty) {
      return res.status(404).json({
        success: false,
        message: 'Warranty not found',
      });
    }

    const allowedFields = [
      'warrantyStartDate',
      'warrantyEndDate',
      'warrantyDuration',
      'warrantyType',
      'termsAndConditions',
      'notes',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        warranty[field] = req.body[field];
      }
    });

    // Recompute end date if duration or start date changed
    if (req.body.warrantyStartDate) {
      warranty.warrantyStartDate = new Date(req.body.warrantyStartDate);
    }
    if (req.body.warrantyEndDate) {
      warranty.warrantyEndDate = new Date(req.body.warrantyEndDate);
    } else if (req.body.warrantyStartDate || req.body.warrantyDuration) {
      warranty.warrantyEndDate = calculateEndDate(
        warranty.warrantyStartDate,
        warranty.warrantyDuration
      );
    }

    // Always recalculate status based on current/updated end date
    warranty.status = determineWarrantyStatus(warranty.warrantyEndDate);

    const updatedWarranty = await warranty.save();
    const populated = await Warranty.findById(updatedWarranty._id).populate(
      'productId',
      'productName brand category modelNumber serialNumber purchasePrice purchaseDate seller'
    );

    res.status(200).json({
      success: true,
      message: 'Warranty updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a warranty
 * @route   DELETE /api/warranties/:id
 * @access  Private
 */
const deleteWarranty = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warranty ID format',
      });
    }

    const warranty = await Warranty.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!warranty) {
      return res.status(404).json({
        success: false,
        message: 'Warranty not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Warranty deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createWarranty,
  getWarranties,
  getWarrantyById,
  updateWarranty,
  deleteWarranty,
};
