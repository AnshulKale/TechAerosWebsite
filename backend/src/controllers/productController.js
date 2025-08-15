import Product from '../models/productModel.js';
import Store from '../models/storeModel.js';
import Category from '../models/categoryModel.js';
import { GetObjectCommand, DeleteObjectCommand  } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';

export const createDraftProduct = async (req, res) => {
  try {
    // It now expects the storeId from the frontend
    const { name, category, storeId } = req.body; 
    if (!name || !category || !storeId) {
      return res.status(400).json({ message: 'Name, category, and storeId are required.' });
    }

    // Security Check: Verify the logged-in user owns the store they are uploading to
    const store = await Store.findOne({ _id: storeId, owner: req.user._id });
    if (!store) {
      return res.status(403).json({ message: 'Not authorized to add products to this store.' });
    }

    const product = new Product({
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-').slice(0, 50) + '-' + Date.now(),
      category,
      store: store._id, // Use the verified storeId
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
    const { description, price, tags, attributes, images, productFiles, isPublished, license, subCategory  } = req.body;
    product.description = description;
    product.price = price;
    product.tags = tags;
    product.attributes = attributes;
    product.images = images;
    product.thumbnailUrl = (req.body.images && req.body.images.length > 0) ? req.body.images[0] : product.thumbnailUrl;
    product.productFiles = productFiles;
    product.license = license;
    product.isPublished = isPublished;
    product.subCategory = subCategory;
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

/**
 * @desc   Delete a product
 * @route  DELETE /api/products/:id
 * @access Private/Owner
 */
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Verify the user owns the store this product belongs to
    const store = await Store.findById(product.store);
    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to delete this product' });
    }

    // TODO: Add logic here to delete the associated files from your R2 bucket.

    await product.deleteOne();
    
    res.json({ message: 'Product removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

/**
 * @desc   Get a single product's details for editing
 * @route  GET /api/products/:id/edit
 * @access Private/Owner
 */
export const getProductForEdit = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Verify ownership
    const store = await Store.findById(product.store);
    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to edit this product' });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

/**
 * @desc   Delete a specific image from a product
 * @route  DELETE /api/products/:id/images
 * @access Private/Owner
 */
export const deleteProductImage = async (req, res) => {
  try {
    const { imagePath } = req.body; // The path of the image to delete
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Verify ownership
    const store = await Store.findById(product.store);
    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    // 1. Delete the file from R2
    const deleteCommand = new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: imagePath,
    });
    await r2.send(deleteCommand);

    // 2. Remove the image path from the product's 'images' array in MongoDB
    product.images = product.images.filter(img => img !== imagePath);
    
    // Also check if this was the thumbnail and clear it if so
    if (product.thumbnailUrl === imagePath) {
        product.thumbnailUrl = product.images[0] || ''; // Set to new first image or empty
    }

    await product.save();
    
    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

/**
 * @desc   Delete a specific product file from a product
 * @route  DELETE /api/products/:id/files
 * @access Private/Owner
 */
export const deleteProductFile = async (req, res) => {
  try {
    const { filePath } = req.body; // The path of the file to delete
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Verify ownership
    const store = await Store.findById(product.store);
    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    // 1. Delete the file from R2
    const deleteCommand = new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: filePath,
    });
    await r2.send(deleteCommand);

    // 2. Remove the file object from the product's 'productFiles' array
    product.productFiles = product.productFiles.filter(file => file.filePath !== filePath);
    
    await product.save();
    
    res.json({ message: 'File deleted successfully', updatedFiles: product.productFiles });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};