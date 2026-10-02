const mongoose = require('mongoose');

const serviceTypes = [
  'Repair',
  'Maintenance',
  'Inspection',
  'Battery Replacement',
  'Screen Replacement',
  'Upgrade',
  'Other',
];

const serviceSchema = new mongoose.Schema(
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
    serviceDate: {
      type: Date,
      required: [true, 'Service date is required'],
    },
    serviceType: {
      type: String,
      enum: {
        values: serviceTypes,
        message: '{VALUE} is not a valid service type',
      },
      default: 'Maintenance',
    },
    serviceProvider: {
      type: String,
      required: [true, 'Service provider is required'],
      trim: true,
      maxlength: [100, 'Service provider name cannot exceed 100 characters'],
    },
    serviceCost: {
      type: Number,
      min: [0, 'Service cost cannot be negative'],
      default: 0,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    documentUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for user queries and product service history
serviceSchema.index({ userId: 1, productId: 1, serviceDate: -1 });
serviceSchema.index({ userId: 1, serviceDate: -1 });

const Service = mongoose.model('Service', serviceSchema);

module.exports = { Service, serviceTypes };
