import asyncHandler from 'express-async-handler';
import Category from '../models/categoryModel.js';


/**
 * 1. GetAllCategories —
 * !Route: GET /api/categories
 * @desc Returns every category document (top-level and subcategories), each
 * populated with its applicableAttributes. Used by the frontend for filter
 * dropdowns and admin panels.
 * @access Public
 */
export const getAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({})
    .populate('applicableAttributes')
    .lean();

  // Sort in JS so documents missing sortOrder go to the end (MongoDB sorts
  // null/missing fields first in ascending order, which is the opposite of what we want).
  categories.sort((a, b) => {
    const aOrder = a.sortOrder ?? 9999;
    const bOrder = b.sortOrder ?? 9999;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return new Date(a.createdAt) - new Date(b.createdAt);
  });

  res.json(categories);
});


/**
 * 2. GetCategoryFilters —
 * !Route: GET /api/categories/:slug/filters
 * @desc Finds a category by slug and returns its applicableAttributes populated
 * as full AttributeField documents. Used to render dynamic filter UI on the
 * browse/search page for a specific category.
 * @access Public
 */
export const getCategoryFilters = asyncHandler(async (req, res) => {
  const slug = req.params.slug;
  if (!slug) {
    return res.status(400).json({ message: 'Category slug is required' });
  }

  const category = await Category.findOne({ slug: slug });

  if (!category) {
    return res.status(404).json({ message: 'Category not found' });
  }
  await category.populate('applicableAttributes');
  
  res.json(category.applicableAttributes);
});


/**
 * 3. CreateCategory —
 * !Route: POST /api/categories
 * @desc Creates a new category. If parent is provided, it becomes a subcategory;
 * if omitted, it is top-level. Checks for slug uniqueness before saving.
 * @access Private — MANAGE_CATEGORIES permission required
 */
export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, parent, applicableAttributes } = req.body;

  const categoryExists = await Category.findOne({ slug });
  if (categoryExists) {
    return res.status(400).json({ message: 'Category with that slug already exists' });
  }

  const category = new Category({
    name,
    slug,
    parent: parent || null,
    applicableAttributes,
  });

  const createdCategory = await category.save();
  res.status(201).json(createdCategory);
});


/**
 * 4. GetCategoryTree —
 * !Route: GET /api/categories/tree
 * @desc Builds and returns a nested tree of all categories in two passes:
 * first maps every category by _id, then links children to their parent's
 * subcategories array. Only one DB query — no recursion.
 * @access Public
 */
export const getCategoryTree = asyncHandler(async (req, res) => {

  const raw = await Category.find({}).lean();
  const allCategories = raw.sort((a, b) => {
    const aO = a.sortOrder ?? 9999;
    const bO = b.sortOrder ?? 9999;
    return aO !== bO ? aO - bO : new Date(a.createdAt) - new Date(b.createdAt);
  });

  const categoryMap = new Map();
  const categoryTree = [];

  allCategories.forEach(category => {
    categoryMap.set(category._id.toString(), { ...category.toObject(), subcategories: [] });
  });

  allCategories.forEach(category => {
    if (category.parent) {
      const parent = categoryMap.get(category.parent.toString());
      if (parent) {
        parent.subcategories.push(categoryMap.get(category._id.toString()));
      }
    } else {
      categoryTree.push(categoryMap.get(category._id.toString()));
    }
  });

  res.json(categoryTree);
});


