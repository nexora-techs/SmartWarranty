const mongoose = require('mongoose');
const { Product } = require('../models/Product');
const { Warranty } = require('../models/Warranty');
const { Service } = require('../models/Service');
const { Notification } = require('../models/Notification');
const { Document } = require('../models/Document');

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private
 */
const createProduct = async (req, res, next) => {
  try {
    const {
      productName,
      brand,
      category,
      modelNumber,
      serialNumber,
      purchaseDate,
      purchasePrice,
      seller,
      description,
    } = req.body;

    // Validation
    if (!productName || !brand || !purchaseDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide product name, brand, and purchase date',
      });
    }

    const parsedDate = new Date(purchaseDate);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid purchase date',
      });
    }

    const product = await Product.create({
      userId: req.user._id, // Enforce authenticated user ownership
      productName,
      brand,
      category: category || 'Other',
      modelNumber: modelNumber || '',
      serialNumber: serialNumber || '',
      purchaseDate: parsedDate,
      purchasePrice: purchasePrice !== undefined ? Number(purchasePrice) : 0,
      seller: seller || '',
      description: description || '',
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all products for logged-in user with search, filter, and pagination
 * @route   GET /api/products
 * @access  Private
 */
const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    // Base query scoped to authenticated user
    const filter = { userId: req.user._id };

    // Search query across name, brand, modelNumber, serialNumber
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [
        { productName: searchRegex },
        { brand: searchRegex },
        { modelNumber: searchRegex },
        { serialNumber: searchRegex },
      ];
    }

    // Filter by Category
    if (req.query.category) {
      filter.category = req.query.category.trim();
    }

    // Filter by Brand
    if (req.query.brand) {
      filter.brand = new RegExp(`^${req.query.brand.trim()}$`, 'i');
    }

    // Sorting (default: newest first)
    const sortBy = req.query.sortBy || 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: order };

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: products.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single product by ID (Strict IDOR protection)
 * @route   GET /api/products/:id
 * @access  Private
 */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format',
      });
    }

    const product = await Product.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing product
 * @route   PUT /api/products/:id
 * @access  Private
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format',
      });
    }

    const product = await Product.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Updatable fields
    const updatableFields = [
      'productName',
      'brand',
      'category',
      'modelNumber',
      'serialNumber',
      'purchaseDate',
      'purchasePrice',
      'seller',
      'description',
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    if (req.body.purchaseDate) {
      const parsedDate = new Date(req.body.purchaseDate);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid purchase date format',
        });
      }
      product.purchaseDate = parsedDate;
    }

    const updatedProduct = await product.save();

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a product
 * @route   DELETE /api/products/:id
 * @access  Private
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format',
      });
    }

    const product = await Product.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Cascade delete related warranties, services, and notifications; unlink documents
    const [warrantyResult, serviceResult, notificationResult] = await Promise.all([
      Warranty.deleteMany({ productId: id, userId: req.user._id }),
      Service.deleteMany({ productId: id, userId: req.user._id }),
      Notification.deleteMany({ productId: id, userId: req.user._id }),
      Document.updateMany(
        { productId: id, userId: req.user._id },
        { $set: { productId: null } }
      ),
    ]);

    res.status(200).json({
      success: true,
      message: 'Product and related warranty records deleted successfully',
      data: {
        id,
        deletedWarranties: warrantyResult.deletedCount,
        deletedServices: serviceResult.deletedCount,
        deletedNotifications: notificationResult.deletedCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
