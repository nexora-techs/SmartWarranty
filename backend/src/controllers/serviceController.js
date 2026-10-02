const mongoose = require('mongoose');
const { Service } = require('../models/Service');
const { Product } = require('../models/Product');

/**
 * @desc    Create a new service record for a product
 * @route   POST /api/services
 * @access  Private
 */
const createService = async (req, res, next) => {
  try {
    const {
      productId,
      serviceDate,
      serviceType,
      serviceProvider,
      serviceCost,
      description,
      documentUrl,
    } = req.body;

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
        message: 'Product not found or not owned by you',
      });
    }

    if (!serviceDate || !serviceProvider) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both service date and service provider',
      });
    }

    const parsedDate = new Date(serviceDate);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service date format',
      });
    }

    const service = await Service.create({
      userId: req.user._id,
      productId,
      serviceDate: parsedDate,
      serviceType: serviceType || 'Maintenance',
      serviceProvider: serviceProvider.trim(),
      serviceCost: serviceCost !== undefined ? Number(serviceCost) : 0,
      description: description ? description.trim() : '',
      documentUrl: documentUrl ? documentUrl.trim() : '',
    });

    const populatedService = await Service.findById(service._id).populate(
      'productId',
      'productName brand category modelNumber'
    );

    res.status(201).json({
      success: true,
      message: 'Service record created successfully',
      data: populatedService,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all service records for the logged-in user with filters & pagination
 * @route   GET /api/services
 * @access  Private
 */
const getServices = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };

    if (req.query.productId && mongoose.Types.ObjectId.isValid(req.query.productId)) {
      filter.productId = req.query.productId;
    }

    if (req.query.serviceType) {
      filter.serviceType = req.query.serviceType.trim();
    }

    const total = await Service.countDocuments(filter);
    const services = await Service.find(filter)
      .populate('productId', 'productName brand category modelNumber')
      .sort({ serviceDate: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: services.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      data: services,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all service records for a specific product
 * @route   GET /api/services/product/:productId or GET /api/services/:productId
 * @access  Private
 */
const getProductServices = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format',
      });
    }

    // Verify product ownership
    const product = await Product.findOne({
      _id: productId,
      userId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by you',
      });
    }

    const services = await Service.find({
      productId,
      userId: req.user._id,
    })
      .populate('productId', 'productName brand category modelNumber')
      .sort({ serviceDate: -1 });

    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single service record by ID or product service records (Dual-resolution IDOR Protected)
 * @route   GET /api/services/:id
 * @access  Private
 */
const getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ID format',
      });
    }

    // 1. First check if it's a specific Service Record ID
    const service = await Service.findOne({
      _id: id,
      userId: req.user._id,
    }).populate('productId', 'productName brand category modelNumber serialNumber');

    if (service) {
      return res.status(200).json({
        success: true,
        data: service,
      });
    }

    // 2. If not a service ID, check if it's a Product ID (supporting GET /api/services/:productId)
    const product = await Product.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (product) {
      const services = await Service.find({
        productId: id,
        userId: req.user._id,
      })
        .populate('productId', 'productName brand category modelNumber')
        .sort({ serviceDate: -1 });

      return res.status(200).json({
        success: true,
        count: services.length,
        data: services,
      });
    }

    res.status(404).json({
      success: false,
      message: 'Service record or product not found',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a service record
 * @route   PUT /api/services/:id
 * @access  Private
 */
const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service ID format',
      });
    }

    const service = await Service.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service record not found',
      });
    }

    const allowedFields = [
      'serviceDate',
      'serviceType',
      'serviceProvider',
      'serviceCost',
      'description',
      'documentUrl',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        service[field] = req.body[field];
      }
    });

    if (req.body.serviceDate) {
      const parsedDate = new Date(req.body.serviceDate);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid service date format',
        });
      }
      service.serviceDate = parsedDate;
    }

    const updated = await service.save();
    const populated = await Service.findById(updated._id).populate(
      'productId',
      'productName brand category'
    );

    res.status(200).json({
      success: true,
      message: 'Service record updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a service record
 * @route   DELETE /api/services/:id
 * @access  Private
 */
const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service ID format',
      });
    }

    const service = await Service.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service record not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service record deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createService,
  getServices,
  getProductServices,
  getServiceById,
  updateService,
  deleteService,
};
