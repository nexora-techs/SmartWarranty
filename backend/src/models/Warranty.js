const mongoose = require('mongoose');
const { calculateEndDate, determineWarrantyStatus, getDaysRemaining } = require('../utils/dateUtils');

const warrantyTypes = [
  'Standard Manufacturer',
  'Extended Warranty',
  'Store Warranty',
  'Lifetime',
  'Other',
];

const warrantyStatuses = ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'];

const warrantySchema = new mongoose.Schema(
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
      required: [true, 'Product ID is required'],
      index: true,
    },
    warrantyStartDate: {
      type: Date,
      required: [true, 'Warranty start date is required'],
    },
    warrantyEndDate: {
      type: Date,
      required: [true, 'Warranty end date is required'],
    },
    warrantyDuration: {
      type: Number, // Duration in months
      min: [1, 'Warranty duration must be at least 1 month'],
      default: 12,
    },
    warrantyType: {
      type: String,
      enum: {
        values: warrantyTypes,
        message: '{VALUE} is not a supported warranty type',
      },
      default: 'Standard Manufacturer',
    },
    status: {
      type: String,
      enum: {
        values: warrantyStatuses,
        message: '{VALUE} is not a valid warranty status',
      },
      default: 'ACTIVE',
      index: true,
    },
    termsAndConditions: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field for dynamic days remaining calculation
warrantySchema.virtual('daysRemaining').get(function () {
  if (!this.warrantyEndDate) return null;
  return getDaysRemaining(this.warrantyEndDate);
});

// Pre-save hook: ensure end date and status are accurately calculated
warrantySchema.pre('save', function (next) {
  // If start date and duration are provided, calculate end date if not explicitly given
  if (this.warrantyStartDate && this.warrantyDuration && !this.warrantyEndDate) {
    this.warrantyEndDate = calculateEndDate(this.warrantyStartDate, this.warrantyDuration);
  }

  // Always compute the server-governed status
  if (this.warrantyEndDate) {
    this.status = determineWarrantyStatus(this.warrantyEndDate);
  }

  next();
});

// Compound indexes for user queries & status filtering
warrantySchema.index({ userId: 1, status: 1 });
warrantySchema.index({ userId: 1, productId: 1 });
warrantySchema.index({ userId: 1, warrantyEndDate: 1 });

const Warranty = mongoose.model('Warranty', warrantySchema);

module.exports = { Warranty, warrantyTypes, warrantyStatuses };
