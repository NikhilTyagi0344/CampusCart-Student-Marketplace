import mongoose from 'mongoose';

/**
 * Product listing schema.
 * Stores pricing, automatic discount computation, condition metadata,
 * ordered gallery images, campus pickup point, and moderation/stock status.
 */
const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [3, 'Product title must be at least 3 characters'],
      maxlength: [120, 'Product title cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    categoryName: {
      type: String,
      trim: true,
      index: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller reference is required'],
      index: true,
    },
    originalPrice: {
      type: Number,
      required: [true, 'Original price is required'],
      min: [1, 'Original price must be at least ₹1'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    condition: {
      type: String,
      enum: ['Brand New', 'Like New', 'Good', 'Fair', 'Used'],
      required: [true, 'Product condition is required'],
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      default: 'Generic',
      index: true,
    },
    purchaseYear: {
      type: Number,
      min: 2010,
      max: 2027,
      default: 2025,
    },
    isNegotiable: {
      type: Boolean,
      default: true,
      index: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Campus pickup location is required'],
      trim: true,
      index: true,
    },
    images: [
      {
        url: { type: String, required: true },
        filename: { type: String, default: '' },
        order: { type: Number, default: 0 },
      },
    ],
    status: {
      type: String,
      enum: ['draft', 'available', 'reserved', 'sold'],
      default: 'available',
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    wishlistCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    stock: {
      type: Number,
      default: 1,
      min: 0,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Automatically validate selling vs original price and calculate discount percentage
productSchema.pre('validate', function computeDiscount(next) {
  if (this.originalPrice > 0 && this.sellingPrice > this.originalPrice) {
    this.invalidate('sellingPrice', 'Selling price cannot exceed original price');
  }
  if (this.originalPrice > 0 && this.sellingPrice >= 0) {
    const rawDiscount = ((this.originalPrice - this.sellingPrice) / this.originalPrice) * 100;
    this.discountPercent = Math.max(0, Math.min(100, Math.round(rawDiscount)));
  }
  next();
});

// Full-text and compound indexes for fast multi-criteria marketplace search
productSchema.index({
  title: 'text',
  description: 'text',
  brand: 'text',
  categoryName: 'text',
  tags: 'text',
});
productSchema.index({ status: 1, approvalStatus: 1, category: 1, sellingPrice: 1 });
productSchema.index({ seller: 1, status: 1, createdAt: -1 });
productSchema.index({ viewCount: -1 });
productSchema.index({ createdAt: -1 });

const Product = mongoose.model('Product', productSchema);
export default Product;
