const mongoose = require('mongoose');
const { Document } = require('../models/Document');
const { Product } = require('../models/Product');
const { Warranty } = require('../models/Warranty');
const storageService = require('../config/cloud');
const ocrService = require('../services/ocrService');
const { calculateEndDate, determineWarrantyStatus } = require('../utils/dateUtils');

/**
 * @desc    Upload a document (invoice, warranty card, bill, etc.)
 * @route   POST /api/documents/upload
 * @access  Private
 */
const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a file to upload',
      });
    }

    const { productId, documentType } = req.body;

    // If productId is provided, verify product exists and belongs to the user
    let validProductId = null;
    if (productId) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product ID format',
        });
      }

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
      validProductId = product._id;
    }

    // Normalize document type
    const normalizedType = documentType ? documentType.toUpperCase().trim() : 'INVOICE';

    // Upload file via decoupled storage abstraction
    const { fileUrl, fileKey } = await storageService.upload(req.file);

    // Save document metadata in MongoDB
    const document = await Document.create({
      userId: req.user._id,
      productId: validProductId,
      documentType: normalizedType,
      fileName: req.file.originalname,
      fileUrl,
      fileKey,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      ocrStatus: 'PENDING',
    });

    const populated = await Document.findById(document._id).populate(
      'productId',
      'productName brand category'
    );

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all documents for the logged-in user
 * @route   GET /api/documents
 * @access  Private
 */
const getDocuments = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };

    if (req.query.productId && mongoose.Types.ObjectId.isValid(req.query.productId)) {
      filter.productId = req.query.productId;
    }

    if (req.query.documentType) {
      filter.documentType = req.query.documentType.toUpperCase().trim();
    }

    const total = await Document.countDocuments(filter);
    const documents = await Document.find(filter)
      .populate('productId', 'productName brand category')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: documents.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      data: documents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single document by ID (IDOR Protected)
 * @route   GET /api/documents/:id
 * @access  Private
 */
const getDocumentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format',
      });
    }

    const document = await Document.findOne({
      _id: id,
      userId: req.user._id,
    }).populate('productId', 'productName brand category modelNumber serialNumber');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete document from storage & database
 * @route   DELETE /api/documents/:id
 * @access  Private
 */
const deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format',
      });
    }

    const document = await Document.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    // Delete physical file from storage provider
    await storageService.delete(document.fileKey);

    // Delete record from database
    await document.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Trigger OCR extraction on an uploaded document
 * @route   POST /api/documents/:id/ocr/extract
 * @access  Private
 */
const triggerOcr = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format',
      });
    }

    const document = await Document.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    // Update status to processing
    document.ocrStatus = 'PROCESSING';
    await document.save();

    try {
      const extractedData = await ocrService.processDocument(document);

      document.ocrStatus = 'COMPLETED';
      document.extractedData = extractedData;
      await document.save();

      res.status(200).json({
        success: true,
        message: 'Document OCR processed successfully. Please review extracted information.',
        data: {
          documentId: document._id,
          fileName: document.fileName,
          ocrStatus: document.ocrStatus,
          extractedData: document.extractedData,
        },
      });
    } catch (err) {
      document.ocrStatus = 'FAILED';
      await document.save();
      throw err;
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify & Confirm OCR extracted data to create/link Product and Warranty
 * @route   POST /api/documents/:id/ocr/confirm
 * @access  Private
 */
const confirmOcrData = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format',
      });
    }

    const document = await Document.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    const {
      productName,
      brand,
      category,
      modelNumber,
      serialNumber,
      purchaseDate,
      purchasePrice,
      seller,
      warrantyDuration,
      warrantyType,
    } = req.body;

    // Required field validation for final product creation
    if (!productName || !brand || !purchaseDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide verified product name, brand, and purchase date',
      });
    }

    const validPurchaseDate = new Date(purchaseDate);
    if (isNaN(validPurchaseDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase date format',
      });
    }

    // 1. Create Product
    const product = await Product.create({
      userId: req.user._id,
      productName: productName.trim(),
      brand: brand.trim(),
      category: category || 'Other',
      modelNumber: modelNumber || '',
      serialNumber: serialNumber || '',
      purchaseDate: validPurchaseDate,
      purchasePrice: purchasePrice !== undefined ? Number(purchasePrice) : 0,
      seller: seller || '',
      description: `Auto-created from invoice document: ${document.fileName}`,
    });

    // 2. Calculate Warranty Details & Create Warranty
    const durationMonths = parseInt(warrantyDuration, 10) || 12;
    const warrantyEndDate = calculateEndDate(validPurchaseDate, durationMonths);
    const status = determineWarrantyStatus(warrantyEndDate);

    const warranty = await Warranty.create({
      userId: req.user._id,
      productId: product._id,
      warrantyStartDate: validPurchaseDate,
      warrantyEndDate,
      warrantyDuration: durationMonths,
      warrantyType: warrantyType || 'Standard Manufacturer',
      status,
      notes: `Verified from invoice: ${document.fileName}`,
    });

    // 3. Associate document with the created product
    document.productId = product._id;
    await document.save();

    res.status(201).json({
      success: true,
      message: 'Product and Warranty successfully created and linked to invoice document',
      data: {
        product,
        warranty,
        documentId: document._id,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
  triggerOcr,
  confirmOcrData,
};
