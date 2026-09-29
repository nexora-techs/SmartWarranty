const mongoose = require('mongoose');

const productCategories = [
  'Electronics',
  'Home Appliances',
  'Computers & Laptops',
  'Mobile & Tablets',
  'Audio & Video',
  'Automotive',
  'Fitness & Sports',
  'Furniture',
  'Other',
];

const productSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required for a product'],
      index: true,
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [120, 'Product name cannot exceed 120 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: [80, 'Brand cannot exceed 80 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      enum: {
        values: productCategories,
        message: '{VALUE} is not a supported category',
      },
      default: 'Other',
    },
    modelNumber: {
      type: String,
      trim: true,
      default: '',
    },
    serialNumber: {
      type: String,
      trim: true,
      default: '',
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
    },
    purchasePrice: {
      type: Number,
      min: [0, 'Purchase price cannot be negative'],
      default: 0,
    },
    seller: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying user's products ordered by recency
productSchema.index({ userId: 1, createdAt: -1 });
// Compound index for search and filtering
productSchema.index({ userId: 1, category: 1 });
productSchema.index({ userId: 1, brand: 1 });

const Product = mongoose.model('Product', productSchema);

module.exports = { Product, productCategories };
