const mongoose = require('mongoose');

const notificationTypes = [
  'WARRANTY_EXPIRING',
  'WARRANTY_EXPIRED',
  'SERVICE_UPDATE',
  'SYSTEM',
];

const notificationSchema = new mongoose.Schema(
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
    warrantyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warranty',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: {
        values: notificationTypes,
        message: '{VALUE} is not a valid notification type',
      },
      default: 'SYSTEM',
      index: true,
    },
    reminderThreshold: {
      type: Number, // Threshold in days (e.g., 30, 7, 1, 0) used for duplicate prevention
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ warrantyId: 1, reminderThreshold: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { Notification, notificationTypes };
