const mongoose = require('mongoose');
const { Document } = require('../models/Document');
const { Product, productCategories } = require('../models/Product');
const { Warranty } = require('../models/Warranty');
const storageService = require('../config/cloud');
const ocrService = require('../services/ocrService');
const { calculateEndDate, determineWarrantyStatus } = require('../utils/dateUtils');

/**
 * @desc    Upload a document (invoice, warranty card, bill, etc.)
 *          Optionally runs in-memory OCR immediately when autoExtract=true using req.file.buffer.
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
    const autoExtract = req.query.autoExtract === 'true' || req.body.autoExtract === 'true';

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

    const normalizedType = documentType ? documentType.toUpperCase().trim() : 'INVOICE';
    const { fileUrl, fileKey } = await storageService.upload(req.file);

    const document = await Document.create({
      userId: req.user._id,
      productId: validProductId,
      documentType: normalizedType,
      fileName: req.file.originalname,
      fileUrl,
      fileKey,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      ocrStatus: autoExtract ? 'PROCESSING' : 'PENDING',
    });

    if (autoExtract) {
      try {
        const extractedData = await ocrService.processDocument(document, req.file.buffer);
        document.ocrStatus = 'COMPLETED';
        document.extractedData = extractedData;
        await document.save();
      } catch (ocrErr) {
        document.ocrStatus = 'FAILED';
        document.extractedData = { error: ocrErr.message };
        await document.save();

        return res.status(422).json({
          success: false,
          message: ocrErr.message || 'Unable to extract text from uploaded invoice',
          data: {
            documentId: document._id,
            fileName: document.fileName,
            ocrStatus: 'FAILED',
          },
        });
      }
    }

    const populated = await Document.findById(document._id).populate(
      'productId',
      'productName brand category'
    );

    return res.status(201).json({
      success: true,
      message: autoExtract
        ? 'Document uploaded and OCR extracted successfully'
        : 'Document uploaded successfully',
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

    await storageService.delete(document.fileKey);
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

    document.ocrStatus = 'PROCESSING';
    await document.save();

    try {
      const extractedData = await ocrService.processDocument(document);

      document.ocrStatus = 'COMPLETED';
      document.extractedData = extractedData;
      await document.save();

      return res.status(200).json({
        success: true,
        message: 'Document OCR processed successfully. Please review extracted information.',
        data: {
          documentId: document._id,
          fileName: document.fileName,
          fileUrl: document.fileUrl,
          ocrStatus: document.ocrStatus,
          extractedData: document.extractedData,
        },
      });
    } catch (err) {
      document.ocrStatus = 'FAILED';
      document.extractedData = { error: err.message };
      await document.save();

      return res.status(422).json({
        success: false,
        message: err.message || 'Unable to extract text from document',
        data: {
          documentId: document._id,
          ocrStatus: 'FAILED',
        },
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Idempotently Verify & Confirm OCR extracted data to create/link Product and Warranty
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

    const {
      productName,
      brand,
      category,
      modelNumber,
      serialNumber,
      purchaseDate,
      purchasePrice,
      price,
      seller,
      storeName,
      warrantyDuration,
      warrantyPeriodMonths,
      warrantyType,
      notes,
    } = req.body;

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

    const resolvedCategory = productCategories.includes(category) ? category : 'Other';
    const resolvedPrice =
      price !== undefined && price !== null
        ? Number(price)
        : purchasePrice !== undefined && purchasePrice !== null
          ? Number(purchasePrice)
          : 0;
    const resolvedSeller = String(storeName || seller || '').trim();
    const rawDurationInput =
      warrantyDuration !== undefined && warrantyDuration !== null
        ? warrantyDuration
        : warrantyPeriodMonths;
    const resolvedDuration = parseInt(rawDurationInput, 10) || 12;

    if (isNaN(resolvedPrice) || resolvedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Purchase price cannot be negative',
      });
    }

    if (resolvedDuration < 1 || resolvedDuration > 120) {
      return res.status(400).json({
        success: false,
        message: 'Warranty duration must be between 1 and 120 months',
      });
    }

    // 1. Check ownership first so unauthorized/missing docs always return 404
    const existingDoc = await Document.findOne({ _id: id, userId: req.user._id });
    if (!existingDoc) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    // 2. Atomically acquire confirmation lock (prevents race-condition duplicates)
    const lockedDoc = await Document.findOneAndUpdate(
      {
        _id: id,
        userId: req.user._id,
        productId: null,
        'extractedData.__confirmLock': { $ne: true },
      },
      {
        $set: { 'extractedData.__confirmLock': true },
      },
      { new: true }
    );

    if (!lockedDoc) {
      return res.status(409).json({
        success: false,
        message: 'This invoice has already been confirmed and linked to a product.',
      });
    }

    try {
      const product = await Product.create({
        userId: req.user._id,
        productName: String(productName).trim(),
        brand: String(brand).trim(),
        category: resolvedCategory,
        modelNumber: String(modelNumber || '').trim(),
        serialNumber: String(serialNumber || '').trim(),
        purchaseDate: validPurchaseDate,
        purchasePrice: resolvedPrice,
        seller: resolvedSeller,
        description: notes || `Auto-created from invoice document: ${lockedDoc.fileName}`,
      });

      const warrantyEndDate = calculateEndDate(validPurchaseDate, resolvedDuration);
      const status = determineWarrantyStatus(warrantyEndDate);

      const warranty = await Warranty.create({
        userId: req.user._id,
        productId: product._id,
        warrantyStartDate: validPurchaseDate,
        warrantyEndDate,
        warrantyDuration: resolvedDuration,
        warrantyType: warrantyType || 'Standard Manufacturer',
        status,
        notes: notes || `Verified from invoice: ${lockedDoc.fileName}`,
      });

      await Document.updateOne(
        { _id: lockedDoc._id },
        {
          $set: { productId: product._id },
          $unset: { 'extractedData.__confirmLock': '' },
        }
      );

      return res.status(201).json({
        success: true,
        message: 'Product and Warranty successfully created and linked to invoice document',
        data: {
          product,
          warranty,
          documentId: lockedDoc._id,
        },
      });
    } catch (creationErr) {
      // Release lock so user can fix input and retry if creation failed
      await Document.updateOne(
        { _id: lockedDoc._id },
        { $unset: { 'extractedData.__confirmLock': '' } }
      ).catch(() => {});
      throw creationErr;
    }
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