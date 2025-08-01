import Product from '../models/productModel.js';
import Store from '../models/storeModel.js';
import Category from '../models/categoryModel.js';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';

export const createDraftProduct = async (req, res) => {
  try {
    const { name, category } = req.body;
    if (!name || !category) {
      return res.status(400).json({ message: 'Product name and category are required to create a draft.' });
    }
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      return res.status(404).json({ message: 'User does not have a store.' });
    }
    const product = new Product({
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-').slice(0, 50) + '-' + Date.now(),
      category,
      store: store._id,
      isPublished: false,
      description: 'Draft description',
    });
    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(400).json({ message: 'Draft product creation failed', error: error.message });
  }
};

export const updateProductDetails = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const store = await Store.findById(product.store);
    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to update this product' });
    }
    const { description, price, tags, attributes, images, productFiles, isPublished, license } = req.body;
    product.description = description;
    product.price = price;
    product.tags = tags;
    product.attributes = attributes;
    product.images = images;
    product.productFiles = productFiles;
    product.license = license;
    product.isPublished = isPublished;
    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    res.status(400).json({ message: 'Product update failed', error: error.message });
  }
};

export const getProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const page = parseInt(req.query.page) || 1;
    
    const query = { 
      isPublished: true,
      // --- THIS IS THE FIX ---
      // This ensures we only fetch products that have a valid, existing category field.
      // It will automatically ignore any documents with a missing or null category,
      // preventing the .populate() command from crashing.
      category: { $exists: true, $ne: null } 
    };

    if (req.query.category) {
      const category = await Category.findOne({ slug: req.query.category });
      if (category) {
        query.category = category._id;
      } else {
        return res.json({ products: [], totalPages: 0, currentPage: 1 });
      }
    }

    const products = await Product.find(query)
      .populate('category', 'name slug') // This will now only run on valid products
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit);

    const totalProducts = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalProducts / limit);

    res.json({
      products,
      currentPage: page,
      totalPages,
      totalProducts,
    });
  } catch (error) {
    // This catch block will now only be for unexpected server errors
    console.error("Error fetching products:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate({
        path: 'store',
        select: 'name slug owner', // Get the store's details
        populate: {
          path: 'owner', // --- NESTED POPULATE ---
          select: 'name'  // From the store's owner, get their name
        }
      })
      .populate('category', 'name');

    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

export const generateDownloadUrl = async (req, res) => {
  try {
    const { filePath } = req.body;
    if (!filePath) {
      return res.status(400).json({ message: 'File path is required.' });
    }
    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: filePath,
    });
    const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
    res.json({ downloadUrl });
  } catch (error) {
    console.error("Error generating download URL:", error);
    res.status(500).json({ message: 'Could not generate download URL' });
  }
};


/**
 * @desc   Get all products for a specific store (for the dashboard)
 * @route  GET /api/products/mystore/:storeId
 * @access Private/Owner
 */
export const getMyStoreProducts = async (req, res) => {
  try {
    const { storeId } = req.params;

    // First, verify the user owns this store
    const store = await Store.findOne({ _id: storeId, owner: req.user._id });
    if (!store) {
      return res.status(401).json({ message: 'Not authorized to view these products.' });
    }

    // If they own the store, fetch all products for that store
    const products = await Product.find({ store: storeId }).sort({ createdAt: -1 });
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};