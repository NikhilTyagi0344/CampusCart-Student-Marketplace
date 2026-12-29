import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createSlug } from '../utils/slugify.js';
import { DEFAULT_CATEGORIES } from '../config/categories.js';

/**
 * Ensures the 15 default categories exist when the database is empty.
 */
export async function ensureDefaultCategories() {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
  }
}

/**
 * GET /api/categories
 * Lists active categories sorted by display order along with live active listing counts.
 */
export const getCategories = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();

  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };

  const [categories, productCounts] = await Promise.all([
    Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { status: 'available', approvalStatus: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(productCounts.map((c) => [c._id.toString(), c.count]));
  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(cat._id.toString()) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

/**
 * GET /api/categories/:slug
 * Retrieves a single category by slug along with its active listing count.
 */
export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug }).lean();
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const productCount = await Product.countDocuments({
    category: category._id,
    status: 'available',
    approvalStatus: 'approved',
  });

  res.json({
    success: true,
    category: { ...category, productCount },
  });
});

/**
 * POST /api/categories (Admin only)
 */
export const createCategory = asyncHandler(async (req, res) => {
  const { name, icon = 'Package', color = '#059669', description = '', displayOrder = 99 } = req.body;
  const slug = createSlug(name);

  const existing = await Category.findOne({ $or: [{ name }, { slug }] });
  if (existing) {
    throw new ApiError(409, 'A category with this name already exists.');
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    icon,
    color,
    description,
    displayOrder,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

/**
 * PUT /api/categories/:id (Admin only)
 */
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const { name, icon, color, description, isActive, displayOrder } = req.body;
  if (name !== undefined) {
    category.name = name.trim();
    category.slug = createSlug(name);
  }
  if (icon !== undefined) category.icon = icon;
  if (color !== undefined) category.color = color;
  if (description !== undefined) category.description = description;
  if (isActive !== undefined) category.isActive = isActive;
  if (displayOrder !== undefined) category.displayOrder = displayOrder;

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

/**
 * DELETE /api/categories/:id (Admin only)
 */
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const attachedProducts = await Product.countDocuments({ category: category._id });
  if (attachedProducts > 0) {
    throw new ApiError(
      400,
      `Cannot delete "${category.name}" because ${attachedProducts} products belong to it. Deactivate it instead.`
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
