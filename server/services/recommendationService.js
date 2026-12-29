import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import Order from '../models/Order.js';

/**
 * Lightweight rule-based recommendation engine powered solely by MongoDB signals
 * (no external AI APIs). Scores candidate listings using:
 *  - Browsing history categories & average price affinity
 *  - Wishlist items & categories
 *  - Past completed/pending order categories
 *  - Product condition quality & listing popularity (views + wishlist count)
 */
export async function getPersonalizedRecommendations(user = null, limit = 8) {
  const baseFilter = {
    status: 'available',
    approvalStatus: 'approved',
    stock: { $gte: 1 },
  };

  if (user) {
    baseFilter.seller = { $ne: user._id };
  }

  // Gather candidate active listings with seller rating populated
  const candidates = await Product.find(baseFilter)
    .populate('seller', 'fullName avatar ratingAverage ratingCount branch academicYear')
    .populate('category', 'name slug icon')
    .sort({ createdAt: -1 })
    .limit(80)
    .lean();

  if (!candidates.length) {
    return [];
  }

  // If guest user, fall back to weighted popularity + discount + condition score
  if (!user) {
    return candidates
      .map((item) => ({
        ...item,
        recommendationScore:
          item.viewCount * 1.2 +
          item.wishlistCount * 4 +
          item.discountPercent * 0.6 +
          (item.isFeatured ? 15 : 0),
      }))
      .sort((a, b) => b.recommendationScore - a.recommendationScore)
      .slice(0, limit);
  }

  // Build user preference profile from recentlyViewed, Wishlist, and Orders
  const preferredCategoryWeights = new Map();
  const excludedIds = new Set();
  const priceSamples = [];

  // 1. Browsing history signals
  if (Array.isArray(user.recentlyViewed) && user.recentlyViewed.length > 0) {
    const viewedIds = user.recentlyViewed.map((rv) => rv.product).filter(Boolean);
    const viewedProducts = await Product.find({ _id: { $in: viewedIds } })
      .select('category sellingPrice')
      .lean();
    for (const vp of viewedProducts) {
      const catKey = vp.category?.toString();
      if (catKey) {
        preferredCategoryWeights.set(catKey, (preferredCategoryWeights.get(catKey) || 0) + 3);
      }
      if (vp.sellingPrice > 0) {
        priceSamples.push(vp.sellingPrice);
      }
    }
  }

  // 2. Wishlist signals (higher intent weight)
  const wishlist = await Wishlist.findOne({ user: user._id }).lean();
  if (wishlist?.items?.length) {
    const wishIds = wishlist.items.map((w) => w.product);
    wishIds.forEach((id) => excludedIds.add(id.toString()));
    const wishProducts = await Product.find({ _id: { $in: wishIds } })
      .select('category sellingPrice')
      .lean();
    for (const wp of wishProducts) {
      const catKey = wp.category?.toString();
      if (catKey) {
        preferredCategoryWeights.set(catKey, (preferredCategoryWeights.get(catKey) || 0) + 5);
      }
      if (wp.sellingPrice > 0) {
        priceSamples.push(wp.sellingPrice);
      }
    }
  }

  // 3. Past purchase history signals
  const pastOrders = await Order.find({
    buyer: user._id,
    status: { $ne: 'Cancelled' },
  })
    .select('items.product items.unitPrice')
    .limit(15)
    .lean();

  if (pastOrders.length) {
    const purchasedIds = pastOrders.flatMap((o) => o.items.map((i) => i.product));
    purchasedIds.forEach((id) => excludedIds.add(id.toString()));
    const purchasedProducts = await Product.find({ _id: { $in: purchasedIds } })
      .select('category sellingPrice')
      .lean();
    for (const pp of purchasedProducts) {
      const catKey = pp.category?.toString();
      if (catKey) {
        preferredCategoryWeights.set(catKey, (preferredCategoryWeights.get(catKey) || 0) + 4);
      }
      if (pp.sellingPrice > 0) {
        priceSamples.push(pp.sellingPrice);
      }
    }
  }

  const avgPreferredPrice =
    priceSamples.length > 0
      ? priceSamples.reduce((sum, p) => sum + p, 0) / priceSamples.length
      : null;

  const conditionBonusMap = {
    'Brand New': 6,
    'Like New': 5,
    Good: 3,
    Fair: 1,
    Used: 0,
  };

  // Score each candidate product transparently
  const scored = candidates
    .filter((item) => !excludedIds.has(item._id.toString()))
    .map((item) => {
      let score = 0;
      const catKey = item.category?._id?.toString() || item.category?.toString();

      // Category affinity boost
      score += (preferredCategoryWeights.get(catKey) || 0) * 8;

      // Price proximity affinity (within +/- 40% of student's typical range)
      if (avgPreferredPrice && avgPreferredPrice > 0) {
        const diffRatio = Math.abs(item.sellingPrice - avgPreferredPrice) / avgPreferredPrice;
        if (diffRatio <= 0.4) {
          score += (1 - diffRatio) * 15;
        }
      }

      // Condition, seller rating, popularity, and discount signals
      score += conditionBonusMap[item.condition] || 0;
      score += (item.seller?.ratingAverage || 0) * 2.5;
      score += Math.min(item.viewCount * 0.4 + item.wishlistCount * 2, 20);
      score += Math.min(item.discountPercent * 0.25, 15);

      return {
        ...item,
        recommendationScore: Math.round(score * 10) / 10,
      };
    });

  return scored
    .sort((a, b) => b.recommendationScore - a.recommendationScore)
    .slice(0, limit);
}

/**
 * Finds similar products in the same category and comparable price band,
 * plus strictly cheaper "Affordable Alternatives" for budget-conscious students.
 */
export async function getProductRelatedRecommendations(product) {
  const minBand = Math.max(0, Math.floor(product.sellingPrice * 0.4));
  const maxBand = Math.ceil(product.sellingPrice * 1.6);

  const [similarProducts, affordableAlternatives] = await Promise.all([
    Product.find({
      _id: { $ne: product._id },
      category: product.category?._id || product.category,
      status: 'available',
      approvalStatus: 'approved',
      stock: { $gte: 1 },
      sellingPrice: { $gte: minBand, $lte: maxBand },
    })
      .populate('seller', 'fullName avatar ratingAverage ratingCount')
      .populate('category', 'name slug icon')
      .sort({ viewCount: -1, createdAt: -1 })
      .limit(4)
      .lean(),

    Product.find({
      _id: { $ne: product._id },
      category: product.category?._id || product.category,
      status: 'available',
      approvalStatus: 'approved',
      stock: { $gte: 1 },
      sellingPrice: { $lt: product.sellingPrice },
    })
      .populate('seller', 'fullName avatar ratingAverage ratingCount')
      .populate('category', 'name slug icon')
      .sort({ sellingPrice: 1, viewCount: -1 })
      .limit(4)
      .lean(),
  ]);

  return { similarProducts, affordableAlternatives };
}
