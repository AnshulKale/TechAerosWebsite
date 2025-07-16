import Product from '../models/productModel.js';
import Store from '../models/storeModel.js'; // We'll need this later

/**
 * @ desc   Fetch all published products
 * @ route  GET /api/products
 * @ access Public
 */
const getProducts = async (req, res) => {
  try {
    const products = await Product.find({ isPublished: true });
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

/**
 * @ desc   Create a new product
 * @ route  POST /api/products
 * @ access Private/Admin
 */
const createProduct = async (req, res) => {
  try {
    // When you have multiple sellers, you'll get the store ID from the logged-in user
    // const store = await Store.findOne({ owner: req.user._id });
    // if (!store) {
    //   return res.status(404).json({ message: 'Admin user does not have a store.' });
    // }

    const { name, description, price, category } = req.body;

    // For now, let's assume you have manually created a Store and Category in your DB
    // and you are using their IDs here.
    const product = new Product({
      name,
      slug: name.toLowerCase().split(' ').join('-'), // Basic slug generation
      description,
      price, // Expecting price in cents
      category, // You'll send the ObjectId of the Category from Postman
      store: '687784e8a71a4c40bde5673b', // TODO: Replace with your actual Store ObjectId
      isPublished: true, // Let's publish it immediately for testing
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(400).json({ message: 'Product creation failed', error: error.message });
  }
};

export { getProducts, createProduct };