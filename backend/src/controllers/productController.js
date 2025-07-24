import Product from '../models/productModel.js';
import Category from '../models/categoryModel.js';
import Store from '../models/storeModel.js';

/**
 * @desc   Fetch products with filtering, sorting, and pagination
 * @route  GET /api/products
 * @access Public
 */
const getProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 25;
    const page = parseInt(req.query.page) || 1;

    const query = { isPublished: true };
    if (req.query.category) {
      const category = await Category.findOne({ slug: req.query.category });
      if (category) {
        query.category = category._id;
      }
    }
    // Future filters for price, attributes, etc., would be added here

    const products = await Product.find(query)
      .limit(limit)
      .skip((page - 1) * limit);

    const totalProducts = await Product.countDocuments(query);

    res.json({
      products,
      currentPage: page,
      totalPages: Math.ceil(totalProducts / limit),
      hasNextPage: page * limit < totalProducts,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

/**
 * @desc   Create a new product
 * @route  POST /api/products
 * @access Private/Admin
 */
const createProduct = async (req, res) => {
  try {
    const { 
      name, 
      description, 
      price, 
      category,
      tags,
      attributes,
      license,
      coverImage,
      productFiles
    } = req.body;

    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      return res.status(404).json({ message: 'User does not have a store to add products to.' });
    }

    const product = new Product({
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-').slice(0, 50), // Basic slugify
      description,
      price,
      category,
      store: store._id,
      tags,
      attributes,
      license,
      coverImage,
      productFiles,
      isPublished: true, // Auto-publish for now
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(400).json({ message: 'Product creation failed', error: error.message });
  }
};


// This is the corrected export statement that includes both functions
export { getProducts, createProduct };