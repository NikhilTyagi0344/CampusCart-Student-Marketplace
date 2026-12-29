import mongoose from 'mongoose';

/**
 * Order schema for campus pickup transactions (offline Cash/UPI on meet).
 * Stores server-verified snapshot prices, negotiated offer links, pickup spot,
 * and full lifecycle status history.
 */
const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        titleSnapshot: { type: String, required: true },
        imageSnapshot: { type: String, default: '' },
        originalPrice: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        offerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Offer',
          default: null,
        },
      },
    ],
    totalOriginalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    discountSavings: {
      type: Number,
      default: 0,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    pickupSlot: {
      type: String,
      trim: true,
      default: 'Flexible Campus Hours (10 AM - 6 PM)',
    },
    buyerNote: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: ['Campus Pickup - Cash on Meet', 'Campus Pickup - UPI on Meet'],
      default: 'Campus Pickup - UPI on Meet',
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Ready for Pickup', 'Completed', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ seller: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
