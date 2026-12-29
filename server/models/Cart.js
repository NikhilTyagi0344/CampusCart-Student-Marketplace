import mongoose from 'mongoose';

/**
 * Shopping Cart schema storing active checkout items and "save for later" items per student.
 * Tracks optional accepted offer references so agreed prices carry into checkout.
 */
const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        savedForLater: {
          type: Boolean,
          default: false,
        },
        agreedPrice: {
          type: Number,
          default: null,
        },
        offerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Offer',
          default: null,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
