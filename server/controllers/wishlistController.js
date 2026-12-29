import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/wishlist
 * Returns the student's wishlisted listings with price-drop indicators.
 */
export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'items.product',
    populate: [
      { path: 'seller', select: 'fullName avatar ratingAverage ratingCount branch' },
      { path: 'category', select: 'name slug icon' },
    ],
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, items: [] });
  }

  const validItems = wishlist.items.filter((item) => item.product !== null);
  if (validItems.length !== wishlist.items.length) {
    wishlist.items = validItems;
    await wishlist.save();
  }

  const items = validItems.map((item) => ({
    _id: item._id,
    product: item.product,
    priceWhenAdded: item.priceWhenAdded,
    priceDropped: item.product.sellingPrice < item.priceWhenAdded,
    priceDropAmount: Math.max(0, item.priceWhenAdded - item.product.sellingPrice),
    addedAt: item.addedAt,
  }));

  res.json({
    success: true,
    items,
    count: items.length,
  });
});

/**
 * POST /api/wishlist/toggle
 * Adds or removes a product from the authenticated user's wishlist and keeps
 * Product.wishlistCount synchronized.
 */
export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;

  const product = await Product.findById(productId);
  if (!product || product.approvalStatus !== 'approved') {
    throw new ApiError(404, 'Product listing not found.');
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, items: [] });
  }

  const existingIndex = wishlist.items.findIndex(
    (item) => item.product.toString() === product._id.toString()
  );

  let wishlisted = false;
  if (existingIndex >= 0) {
    wishlist.items.splice(existingIndex, 1);
    product.wishlistCount = Math.max(0, (product.wishlistCount || 1) - 1);
    wishlisted = false;
  } else {
    wishlist.items.unshift({
      product: product._id,
      priceWhenAdded: product.sellingPrice,
    });
    product.wishlistCount = (product.wishlistCount || 0) + 1;
    wishlisted = true;
  }

  await Promise.all([wishlist.save(), product.save()]);

  res.json({
    success: true,
    wishlisted,
    message: wishlisted ? 'Added to wishlist.' : 'Removed from wishlist.',
    count: wishlist.items.length,
    productIds: wishlist.items.map((i) => i.product.toString()),
  });
});

/**
 * DELETE /api/wishlist/:productId
 */
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    throw new ApiError(404, 'Wishlist not found.');
  }

  const hadItem = wishlist.items.some((i) => i.product.toString() === req.params.productId);
  if (hadItem) {
    wishlist.items = wishlist.items.filter(
      (i) => i.product.toString() !== req.params.productId
    );
    await wishlist.save();
    await Product.findByIdAndUpdate(req.params.productId, {
      $inc: { wishlistCount: -1 },
    });
  }

  res.json({
    success: true,
    message: 'Removed from wishlist.',
    count: wishlist.items.length,
  });
});
