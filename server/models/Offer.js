import mongoose from 'mongoose';

/**
 * Offer schema supporting multi-round price negotiation between buyer and seller.
 * Tracks offer status transitions and full negotiation history for auditability.
 */
const offerSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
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
    proposedPrice: {
      type: Number,
      required: [true, 'Proposed offer price is required'],
      min: [1, 'Proposed price must be at least ₹1'],
    },
    counterPrice: {
      type: Number,
      default: null,
    },
    acceptedPrice: {
      type: Number,
      default: null,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    sellerMessage: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Countered', 'Withdrawn', 'Expired'],
      default: 'Pending',
      index: true,
    },
    history: [
      {
        actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        actorRole: { type: String, enum: ['buyer', 'seller'] },
        action: { type: String, required: true },
        amount: { type: Number },
        message: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

offerSchema.index({ product: 1, buyer: 1, status: 1 });
offerSchema.index({ seller: 1, status: 1, createdAt: -1 });

const Offer = mongoose.model('Offer', offerSchema);
export default Offer;
