import Category from '../models/categoryModel.js';
import AttributeField from '../models/attributeFieldModel.js';

// @desc   Fetch all categories
// @route  GET /api/categories
// @access Public
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ parent: null }); // Fetch only top-level categories
    // In a real app, you might want to populate sub-categories recursively
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc   Fetch filters for a specific category
// @route  GET /api/categories/:slug/filters
// @access Public
const getCategoryFilters = async (req, res) => {
  // --- DEBUGGING STEP 1 ---
  // Let's see what parameters Express is actually giving us from the URL.
  console.log('--- getCategoryFilters CONTROLLER HIT ---');
  console.log('Received params:', req.params);

  try {
    const slug = req.params.slug;
    if (!slug) {
      console.log('Error: No slug parameter was provided in the URL.');
      return res.status(400).json({ message: 'Category slug is required' });
    }

    console.log(`Searching for category with slug: '${slug}'`);
    const category = await Category.findOne({ slug: slug });

    // --- DEBUGGING STEP 2 ---
    // Let's see what the database query returns.
    if (!category) {
      console.log('Database Result: Category not found.');
      return res.status(404).json({ message: 'Category not found' });
    }
    console.log('Database Result: Found category:', category.name);

    // Now, we populate
    await category.populate('applicableAttributes');
    
    console.log('Sending filters:', category.applicableAttributes);
    res.json(category.applicableAttributes);

  } catch (error) {
    console.error('--- CATCH BLOCK ERROR ---', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

const createCategory = async (req, res) => {
  try {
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
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};


/**
 * @desc   Fetch all categories and sub-categories at once
 * @route  GET /api/categories/all
 * @access Public
 */
const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find({}); // Find all documents
    res.json(categories);
  } catch (error) {
    // --- THIS IS THE FIX ---
    // Log the error on the server for debugging purposes
    console.error('Error fetching all categories:', error);
    // Send a generic error response to the client
    res.status(500).json({ message: 'Server Error' });
  }
};


export const getCategoryTree = async (req, res) => {
  try {
    const allCategories = await Category.find({});
    
    const categoryMap = new Map();
    const categoryTree = [];

    // First pass: create a map of all categories by their ID
    allCategories.forEach(category => {
      categoryMap.set(category._id.toString(), { ...category.toObject(), subcategories: [] });
    });

    // Second pass: build the tree structure
    allCategories.forEach(category => {
      if (category.parent) {
        const parent = categoryMap.get(category.parent.toString());
        if (parent) {
          parent.subcategories.push(categoryMap.get(category._id.toString()));
        }
      } else {
        // This is a top-level category
        categoryTree.push(categoryMap.get(category._id.toString()));
      }
    });

    res.json(categoryTree);
  } catch (error) {
    console.error("Error fetching category tree:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};


export { getCategories, getCategoryFilters, createCategory, getAllCategories };

