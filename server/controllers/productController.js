import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Wishlist from '../models/Wishlist.js';
import Cart from '../models/Cart.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createSlug, escapeRegex } from '../utils/slugify.js';
import { assertValidUploadedImages, deleteLocalUploadByUrl } from '../config/multer.js';
import { createNotification } from '../utils/notificationHelper.js';
import { logActivity } from '../utils/activityLogger.js';
import {
  getPersonalizedRecommendations,
  getProductRelatedRecommendations,
} from '../services/recommendationService.js';
import { ensureDefaultCategories } from './categoryController.js';

/**
 * GET /api/products/homepage
 * Single aggregated payload powering all dynamic CampusCart homepage sections
 * and real-time MongoDB marketplace statistics.
 */
export const getHomepageData = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();

  const [
    categories,
    categoryCounts,
    recentlyListed,
    featuredProducts,
    bestDeals,
    under500,
    recommended,
    totalStudents,
    activeListings,
    completedTransactions,
    allActiveCount,
  ] = await Promise.all([
    Category.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
    Product.aggregate([
      { $match: { status: 'available', approvalStatus: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Product.find({ status: 'available', approvalStatus: 'approved' })
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch')
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({ status: 'available', approvalStatus: 'approved', isFeatured: true })
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch')
      .populate('category', 'name slug icon')
      .sort({ viewCount: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({ status: 'available', approvalStatus: 'approved', discountPercent: { $gte: 20 } })
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch')
      .populate('category', 'name slug icon')
      .sort({ discountPercent: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({ status: 'available', approvalStatus: 'approved', sellingPrice: { $lte: 500 } })
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch')
      .populate('category', 'name slug icon')
      .sort({ sellingPrice: 1, viewCount: -1 })
      .limit(8)
      .lean(),
    getPersonalizedRecommendations(req.user || null, 8),
    User.countDocuments({ role: 'student', isSuspended: false }),
    Product.countDocuments({ status: 'available', approvalStatus: 'approved' }),
    Order.countDocuments({ status: 'Completed' }),
    Product.aggregate([
      { $match: { status: 'available', approvalStatus: 'approved' } },
      {
        $group: {
          _id: null,
          avgDiscount: { $avg: '$discountPercent' },
          totalCatalogSavings: { $sum: { $subtract: ['$originalPrice', '$sellingPrice'] } },
        },
      },
    ]),
  ]);

  const countMap = new Map(categoryCounts.map((c) => [c._id.toString(), c.count]));
  const enrichedCategories = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(cat._id.toString()) || 0,
  }));

  // Resolve Electronics and Academic vertical sections cleanly
  const electronicsSlugs = new Set([
    'laptops',
    'smartphones',
    'headphones',
    'electronics',
    'computer-accessories',
    'scientific-calculators',
  ]);
  const academicSlugs = new Set([
    'academic-books',
    'engineering-books',
    'scientific-calculators',
    'stationery',
    'lab-equipment',
  ]);

  const electronicsCatIds = categories
    .filter((c) => electronicsSlugs.has(c.slug))
    .map((c) => c._id);
  const academicCatIds = categories
    .filter((c) => academicSlugs.has(c.slug))
    .map((c) => c._id);

  // Curated homepage shelves group multiple category slugs into cohesive discovery rows
  // without hardcoding database ObjectIds that differ across local environments.
  const [popularElectronics, academicEssentials] = await Promise.all([
    Product.find({
      category: { $in: electronicsCatIds },
      status: 'available',
      approvalStatus: 'approved',
    })
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch')
      .populate('category', 'name slug icon')
      .sort({ viewCount: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({
      category: { $in: academicCatIds },
      status: 'available',
      approvalStatus: 'approved',
    })
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch')
      .populate('category', 'name slug icon')
      .sort({ viewCount: -1, createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  // Populate recently viewed items for logged-in students
  let recentlyViewed = [];
  if (req.user?.recentlyViewed?.length) {
    const ids = req.user.recentlyViewed.map((rv) => rv.product).slice(0, 8);
    const rvDocs = await Product.find({
      _id: { $in: ids },
      approvalStatus: 'approved',
    })
      .populate('seller', 'fullName avatar ratingAverage ratingCount')
      .populate('category', 'name slug icon')
      .lean();
    const docMap = new Map(rvDocs.map((d) => [d._id.toString(), d]));
    recentlyViewed = ids.map((id) => docMap.get(id.toString())).filter(Boolean);
  }

  res.json({
    success: true,
    stats: {
      totalStudents,
      activeListings,
      completedTransactions,
      categoriesCount: categories.length,
      avgDiscount: Math.round(allActiveCount[0]?.avgDiscount || 0),
      totalSavingsPotential: Math.round(allActiveCount[0]?.totalCatalogSavings || 0),
    },
    categories: enrichedCategories,
    recentlyListed,
    featuredProducts: featuredProducts.length ? featuredProducts : recentlyListed.slice(0, 4),
    bestDeals,
    under500,
    recommended,
    popularElectronics,
    academicEssentials,
    recentlyViewed,
  });
});

/**
 * GET /api/products
 * Advanced database search & multi-facet product filtering with pagination.
 */
export const getProducts = asyncHandler(async (req, res) => {
  const {
    q = '',
    category,
    minPrice,
    maxPrice,
    condition,
    brand,
    pickupLocation,
    negotiable,
    availableOnly = 'true',
    minSellerRating,
    featured,
    underPrice,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { approvalStatus: 'approved' };

  if (availableOnly === 'true') {
    filter.status = 'available';
    filter.stock = { $gte: 1 };
  } else {
    filter.status = { $in: ['available', 'reserved', 'sold'] };
  }

  // Keyword search across title, description, brand, categoryName, and tags
  const trimmedQ = String(q).trim();
  if (trimmedQ) {
    const safeRegex = new RegExp(escapeRegex(trimmedQ), 'i');
    filter.$or = [
      { title: safeRegex },
      { description: safeRegex },
      { brand: safeRegex },
      { categoryName: safeRegex },
      { tags: safeRegex },
    ];

    // Record keyword in authenticated student's search history
    if (req.user && trimmedQ.length >= 2) {
      const updatedHistory = [
        trimmedQ,
        ...(req.user.searchHistory || []).filter(
          (term) => term.toLowerCase() !== trimmedQ.toLowerCase()
        ),
      ].slice(0, 12);
      req.user.searchHistory = updatedHistory;
      await req.user.save().catch(() => {});
    }
  }

  // Category filter supports either ObjectId or category slug
  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase() }).select('_id').lean();
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        return res.json({
          success: true,
          products: [],
          pagination: { total: 0, page: 1, limit: Number(limit), pages: 0 },
          facets: { brands: [], pickupLocations: [] },
        });
      }
    }
  }

  // Price range filters
  const priceFilter = {};
  if (minPrice !== undefined && minPrice !== '') {
    priceFilter.$gte = Number(minPrice);
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    priceFilter.$lte = Number(maxPrice);
  }
  if (underPrice !== undefined && underPrice !== '') {
    priceFilter.$lte = Number(underPrice);
  }
  if (Object.keys(priceFilter).length > 0) {
    filter.sellingPrice = priceFilter;
  }

  if (condition) {
    const conditions = String(condition)
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    if (conditions.length > 0) {
      filter.condition = { $in: conditions };
    }
  }

  if (brand && brand !== 'all') {
    filter.brand = new RegExp(`^${escapeRegex(brand.trim())}$`, 'i');
  }

  if (pickupLocation && pickupLocation !== 'all') {
    filter.pickupLocation = new RegExp(escapeRegex(pickupLocation.trim()), 'i');
  }

  if (negotiable === 'true') {
    filter.isNegotiable = true;
  } else if (negotiable === 'false') {
    filter.isNegotiable = false;
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  // Seller rating filter resolved via matching seller IDs
  if (minSellerRating && Number(minSellerRating) > 0) {
    const qualifiedSellers = await User.find({
      ratingAverage: { $gte: Number(minSellerRating) },
    })
      .select('_id')
      .lean();
    filter.seller = { $in: qualifiedSellers.map((s) => s._id) };
  }

  // Map UI sort keys through a strict allowlist instead of forwarding raw query strings
  // to Mongoose .sort(), preventing field probing or unindexed sort DOS attacks.
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { sellingPrice: 1, createdAt: -1 },
    price_desc: { sellingPrice: -1, createdAt: -1 },
    most_viewed: { viewCount: -1, createdAt: -1 },
    discount_desc: { discountPercent: -1, createdAt: -1 },
  };
  const sortCriteria = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * pageSize;

  const [products, total, brands, pickupLocations] = await Promise.all([
    Product.find(filter)
      .populate('seller', 'fullName avatar ratingAverage ratingCount branch academicYear')
      .populate('category', 'name slug icon')
      .sort(sortCriteria)
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Product.countDocuments(filter),
    Product.distinct('brand', { status: 'available', approvalStatus: 'approved' }),
    Product.distinct('pickupLocation', { status: 'available', approvalStatus: 'approved' }),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      limit: pageSize,
      pages: Math.ceil(total / pageSize),
    },
    facets: {
      brands: brands.filter(Boolean).sort(),
      pickupLocations: pickupLocations.filter(Boolean).sort(),
    },
  });
});

/**
 * GET /api/products/suggestions?q=...
 * Fast typeahead suggestions combining matching listings, brands, and categories.
 */
export const getSearchSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({
      success: true,
      suggestions: [],
      searchHistory: req.user?.searchHistory || [],
    });
  }

  const safeRegex = new RegExp(escapeRegex(q), 'i');
  const [matchingProducts, matchingCategories] = await Promise.all([
    Product.find({
      status: 'available',
      approvalStatus: 'approved',
      $or: [{ title: safeRegex }, { brand: safeRegex }],
    })
      .select('title sellingPrice images brand categoryName')
      .limit(6)
      .lean(),
    Category.find({ isActive: true, name: safeRegex }).select('name slug icon').limit(3).lean(),
  ]);

  res.json({
    success: true,
    suggestions: matchingProducts,
    categories: matchingCategories,
    searchHistory: req.user?.searchHistory || [],
  });
});

/**
 * GET /api/products/recommendations
 * Returns personalized recommendations, trending items, and recently viewed items.
 */
export const getRecommendations = asyncHandler(async (req, res) => {
  const [recommended, trending] = await Promise.all([
    getPersonalizedRecommendations(req.user || null, 8),
    Product.find({ status: 'available', approvalStatus: 'approved' })
      .populate('seller', 'fullName avatar ratingAverage ratingCount')
      .populate('category', 'name slug icon')
      .sort({ viewCount: -1, wishlistCount: -1 })
      .limit(8)
      .lean(),
  ]);

  res.json({
    success: true,
    recommended,
    trending,
  });
});

/**
 * GET /api/products/my-listings
 * Lists all products created by the currently logged-in student (including drafts & sold).
 */
export const getMyListings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { seller: req.user._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const products = await Product.find(filter)
    .populate('category', 'name slug icon')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    products,
  });
});

/**
 * GET /api/products/:id
 * Returns complete product details, increments view count, updates user's
 * recentlyViewed list, and returns similar/affordable alternatives + reviews.
 */
export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate(
      'seller',
      'fullName rollNumber branch academicYear avatar bio hostelOrBlock ratingAverage ratingCount createdAt'
    )
    .populate('category', 'name slug icon');

  if (!product) {
    throw new ApiError(404, 'Product listing not found.');
  }

  const isOwner = req.user && product.seller._id.toString() === req.user._id.toString();
  const isAdmin = req.user && req.user.role === 'admin';

  if ((product.status === 'draft' || product.approvalStatus !== 'approved') && !isOwner && !isAdmin) {
    throw new ApiError(404, 'This listing is currently unavailable.');
  }

  // Increment viewCount only when non-owners view the listing
  if (!isOwner) {
    product.viewCount += 1;
    await product.save();
  }

  // Track in logged-in student's recently viewed products (max 15 items)
  if (req.user && !isOwner) {
    const filtered = (req.user.recentlyViewed || []).filter(
      (rv) => rv.product?.toString() !== product._id.toString()
    );
    req.user.recentlyViewed = [
      { product: product._id, viewedAt: new Date() },
      ...filtered,
    ].slice(0, 15);
    await req.user.save().catch(() => {});
  }

  const [{ similarProducts, affordableAlternatives }, sellerReviews, sellerSoldCount] =
    await Promise.all([
      getProductRelatedRecommendations(product),
      Review.find({ seller: product.seller._id, isHidden: false })
        .populate('reviewer', 'fullName avatar branch')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Product.countDocuments({ seller: product.seller._id, status: 'sold' }),
    ]);

  res.json({
    success: true,
    product,
    sellerStats: {
      soldCount: sellerSoldCount,
    },
    similarProducts,
    affordableAlternatives,
    sellerReviews,
  });
});

/**
 * POST /api/products
 * Creates a new product listing with local Multer-uploaded images and automatic discount.
 */
export const createProduct = asyncHandler(async (req, res) => {
  if (req.files?.length) {
    await assertValidUploadedImages(req.files);
  }

  const {
    title,
    category,
    description,
    originalPrice,
    sellingPrice,
    condition,
    brand = 'Generic',
    purchaseYear = 2025,
    isNegotiable = true,
    pickupLocation,
    status = 'available',
    tags = '',
  } = req.body;

  const categoryDoc = await Category.findById(category);
  if (!categoryDoc) {
    throw new ApiError(400, 'Selected category does not exist.');
  }

  const allowedInitialStatuses = ['available', 'draft'];
  const resolvedStatus = allowedInitialStatuses.includes(status) ? status : 'available';

  const uploadedImages = (req.files || []).map((file, idx) => ({
    url: `/uploads/products/${file.filename}`,
    filename: file.filename,
    order: idx,
  }));

  const parsedTags = Array.isArray(tags)
    ? tags
    : String(tags)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const product = await Product.create({
    title,
    slug: createSlug(title, true),
    description,
    category: categoryDoc._id,
    categoryName: categoryDoc.name,
    seller: req.user._id,
    originalPrice: Number(originalPrice),
    sellingPrice: Number(sellingPrice),
    condition,
    brand: brand || 'Generic',
    purchaseYear: Number(purchaseYear) || 2025,
    isNegotiable: isNegotiable === true || isNegotiable === 'true',
    pickupLocation,
    images: uploadedImages,
    status: resolvedStatus,
    approvalStatus: 'approved',
    stock: resolvedStatus === 'draft' ? 1 : 1,
    tags: parsedTags,
  });

  await product.populate([
    { path: 'category', select: 'name slug icon' },
    { path: 'seller', select: 'fullName avatar ratingAverage ratingCount' },
  ]);

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_CREATED',
    entityType: 'Product',
    entityId: product._id,
    description: `${req.user.fullName} listed "${product.title}" for ₹${product.sellingPrice}.`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message:
      resolvedStatus === 'draft'
        ? 'Listing saved as draft.'
        : 'Product listed successfully on CampusCart!',
    product,
  });
});

/**
 * PUT /api/products/:id
 * Updates an existing listing, handles image reordering/deletions, and notifies
 * wishlisted students if the selling price drops.
 */
export const updateProduct = asyncHandler(async (req, res) => {
  if (req.files?.length) {
    await assertValidUploadedImages(req.files);
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product listing not found.');
  }

  const isOwner = product.seller.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to edit this listing.');
  }

  const previousSellingPrice = product.sellingPrice;

  const {
    title,
    category,
    description,
    originalPrice,
    sellingPrice,
    condition,
    brand,
    purchaseYear,
    isNegotiable,
    pickupLocation,
    status,
    existingImages,
    tags,
  } = req.body;

  if (title !== undefined) {
    product.title = title;
    product.slug = createSlug(title, true);
  }
  if (category !== undefined) {
    const catDoc = await Category.findById(category);
    if (!catDoc) {
      throw new ApiError(400, 'Selected category does not exist.');
    }
    product.category = catDoc._id;
    product.categoryName = catDoc.name;
  }
  if (description !== undefined) product.description = description;
  if (originalPrice !== undefined) product.originalPrice = Number(originalPrice);
  if (sellingPrice !== undefined) product.sellingPrice = Number(sellingPrice);
  if (condition !== undefined) product.condition = condition;
  if (brand !== undefined) product.brand = brand;
  if (purchaseYear !== undefined) product.purchaseYear = Number(purchaseYear);
  if (isNegotiable !== undefined) {
    product.isNegotiable = isNegotiable === true || isNegotiable === 'true';
  }
  if (pickupLocation !== undefined) product.pickupLocation = pickupLocation;
  if (status !== undefined && ['draft', 'available', 'sold'].includes(status)) {
    product.status = status;
    product.stock = status === 'sold' ? 0 : 1;
  }
  if (tags !== undefined) {
    product.tags = Array.isArray(tags)
      ? tags
      : String(tags)
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
  }

  // Handle retained/reordered existing images + newly uploaded images
  let finalImages = product.images;
  if (existingImages !== undefined) {
    let parsedExisting = [];
    try {
      parsedExisting =
        typeof existingImages === 'string' ? JSON.parse(existingImages) : existingImages;
    } catch {
      parsedExisting = [];
    }

    const retainedUrls = new Set(
      parsedExisting.map((img) => (typeof img === 'string' ? img : img.url)).filter(Boolean)
    );

    // Delete any removed local product images from disk
    for (const oldImg of product.images) {
      if (!retainedUrls.has(oldImg.url)) {
        await deleteLocalUploadByUrl(oldImg.url);
      }
    }

    const existingMap = new Map(product.images.map((img) => [img.url, img]));
    finalImages = parsedExisting
      .map((item, idx) => {
        const url = typeof item === 'string' ? item : item.url;
        const found = existingMap.get(url);
        return found ? { url: found.url, filename: found.filename, order: idx } : null;
      })
      .filter(Boolean);
  }

  if (req.files?.length) {
    const startOrder = finalImages.length;
    const newImages = req.files.map((file, idx) => ({
      url: `/uploads/products/${file.filename}`,
      filename: file.filename,
      order: startOrder + idx,
    }));
    finalImages = [...finalImages, ...newImages].slice(0, 6);
  }

  product.images = finalImages;
  await product.save();

  // Notify wishlisted users when seller lowers the price on an available item
  if (
    product.status === 'available' &&
    product.sellingPrice < previousSellingPrice
  ) {
    const wishlists = await Wishlist.find({ 'items.product': product._id }).select('user').lean();
    const io = req.app.get('io');
    await Promise.all(
      wishlists
        .filter((w) => w.user.toString() !== product.seller.toString())
        .map((w) =>
          createNotification(
            {
              recipient: w.user,
              actor: req.user._id,
              type: 'wishlist_price_drop',
              title: 'Price Drop on Wishlisted Item!',
              message: `"${product.title}" dropped from ₹${previousSellingPrice} to ₹${product.sellingPrice}.`,
              link: `/products/${product._id}`,
              metadata: {
                productId: product._id,
                oldPrice: previousSellingPrice,
                newPrice: product.sellingPrice,
              },
            },
            io
          )
        )
    );
  }

  await product.populate([
    { path: 'category', select: 'name slug icon' },
    { path: 'seller', select: 'fullName avatar ratingAverage ratingCount' },
  ]);

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product,
  });
});

/**
 * PATCH /api/products/:id/status
 * Quickly toggles listing status between available, draft, and sold.
 */
export const updateProductStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['available', 'draft', 'sold'].includes(status)) {
    throw new ApiError(400, 'Invalid product status. Choose available, draft, or sold.');
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product listing not found.');
  }

  const isOwner = product.seller.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to change this listing status.');
  }

  product.status = status;
  product.stock = status === 'sold' ? 0 : 1;
  await product.save();

  res.json({
    success: true,
    message: `Listing marked as ${status}.`,
    product,
  });
});

/**
 * DELETE /api/products/:id
 * Deletes a listing (blocked if active orders are pending/in-progress) and cleans up uploads.
 */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product listing not found.');
  }

  const isOwner = product.seller.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this listing.');
  }

  const activeOrder = await Order.findOne({
    'items.product': product._id,
    status: { $in: ['Pending', 'Accepted', 'Ready for Pickup'] },
  }).lean();

  if (activeOrder) {
    throw new ApiError(
      400,
      'Cannot delete this listing while an active pickup order is in progress.'
    );
  }

  for (const img of product.images) {
    await deleteLocalUploadByUrl(img.url);
  }

  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { items: { product: product._id } } }),
    product.deleteOne(),
  ]);

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_DELETED',
    entityType: 'Product',
    entityId: product._id,
    description: `Listing "${product.title}" was deleted.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Product listing deleted successfully.',
  });
});
