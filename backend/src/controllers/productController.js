import Product from '../models/productModel.js';
import Store from '../models/storeModel.js';
import Category from '../models/categoryModel.js';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
/**
 * @desc   Create an initial "draft" of the product to get a unique ID
 * @route  POST /api/products
 * @access Private/Admin
 */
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
      slug: name.toLowerCase().replace(/\s+/g, '-').slice(0, 50) + '-' + Date.now(), // Ensure slug is unique for drafts
      category,
      store: store._id,
      isPublished: false, // Always starts as an unpublished draft
      description: 'Draft description', // Placeholder
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(400).json({ message: 'Draft product creation failed', error: error.message });
  }
};

/**
 * @desc   Update the product with all details after files are uploaded
 * @route  PATCH /api/products/:id
 * @access Private/Admin
 */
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

/**
 * @desc   Fetch products with filtering, sorting, and pagination
 * @route  GET /api/products
 * @access Public
 */
// In productController.js

export const getProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const page = parseInt(req.query.page) || 1;
    // We only want to show published products on the homepage
    const query = { isPublished: true }; 

    if (req.query.category) {
      const category = await Category.findOne({ slug: req.query.category });
      // If the category exists, add it to our search query
      if (category) {
        query.category = category._id;
      } else {
        // If the category slug is invalid, return no products
        return res.json({ products: [], totalPages: 0, currentPage: 1 });
      }
    }

    // Find products and populate the category name
    const products = await Product.find(query)
      .populate('category', 'name slug') // <-- Add this to get category info
      .sort({ createdAt: -1 }) // <-- Optional: sort by newest first
      .limit(limit)
      .skip((page - 1) * limit);

    const totalProducts = await Product.countDocuments(query);
    const hasNextPage = page * limit < totalProducts;

    res.json({
      products,
      currentPage: page,
      totalPages: Math.ceil(totalProducts / limit),
      hasNextPage,
      totalProducts,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate({
        path: 'store',
        select: 'name owner', // Select the store name and owner ID
        populate: {
          path: 'owner',
          select: 'name' // From the owner, select their name
        }
      })
      .populate('category', 'name'); // From the category, select its name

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

    // Generate the presigned URL, valid for 5 minutes
    const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

    res.json({ downloadUrl });

  } catch (error) {
    console.error("Error generating download URL:", error);
    res.status(500).json({ message: 'Could not generate download URL' });
  }
};

