const mongoose = require('mongoose');

const documentTypes = [
  'INVOICE',
  'WARRANTY_CARD',
  'PURCHASE_BILL',
  'SERVICE_DOCUMENT',
  'OTHER',
];

const ocrStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
      index: true,
    },
    documentType: {
      type: String,
      enum: {
        values: documentTypes,
        message: '{VALUE} is not a supported document type',
      },
      default: 'INVOICE',
    },
    fileName: {
      type: String,
      required: [true, 'File name is required'],
      trim: true,
    },
    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
      trim: true,
    },
    fileKey: {
      type: String,
      required: [true, 'File storage key is required'],
      trim: true,
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
    },
    fileSize: {
      type: Number,
      required: [true, 'File size is required'],
    },
    ocrStatus: {
      type: String,
      enum: {
        values: ocrStatuses,
        message: '{VALUE} is not a valid OCR status',
      },
      default: 'PENDING',
    },
    extractedData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes
documentSchema.index({ userId: 1, documentType: 1 });
documentSchema.index({ userId: 1, productId: 1 });
documentSchema.index({ userId: 1, createdAt: -1 });

const Document = mongoose.model('Document', documentSchema);

module.exports = { Document, documentTypes, ocrStatuses };
