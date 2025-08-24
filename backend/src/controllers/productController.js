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
        const productForSync = await Product.findById(createdProduct._id)
        .populate('category')
        .populate('store');
    
    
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
            const productForSync = await Product.findById(updatedProduct._id)
            .populate('category')
            .populate('store');

        
    res.json(updatedProduct);
  } catch (error) {
    res.status(400).json({ message: 'Product update failed', error: error.message });
  }
};

// Replace the existing getProducts function with this one

export const getProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 48;
    const page = parseInt(req.query.page) || 1;

    const pipeline = [];

    // --- 1. $search (only if search query present) ---
    // FIX: Changed from req.query.query to req.query.search to match the frontend
    if (req.query.search) {
      pipeline.push({
        $search: {
          index: "default",
          compound: {
            should: [
              {
                autocomplete: {
                  query: req.query.search, // FIX: Use req.query.search
                  path: "name",
                  score: { boost: { value: 3 } },
                  fuzzy: { maxEdits: 1 }
                }
              },
              {
                text: {
                  query: req.query.search, // FIX: Use req.query.search
                  path: ["description", "tags"],
                  fuzzy: { maxEdits: 1 }
                }
              }
            ]
          }
        }
      });
      pipeline.push({ $addFields: { score: { $meta: "searchScore" } } });
    }

    // --- 2. Filters ---
    const matchStage = { isPublished: true };

    // FIX: Added logic to filter by a specific store slug
    if (req.query.storeSlug) {
      const store = await Store.findOne({ slug: req.query.storeSlug }).select('_id');
      if (store) {
        matchStage.store = store._id;
      } else {
        // If the store slug is invalid, return no products
        return res.json({ products: [], totalPages: 0, currentPage: 1, totalProducts: 0 });
      }
    }

    if (req.query.category) {
      const category = await Category.findOne({ slug: req.query.category });
      if (category) {
        const subcategories = await Category.find({ parent: category._id });
        const categoryIds = [category._id, ...subcategories.map(sub => sub._id)];
        matchStage.category = { $in: categoryIds };
      } else {
        return res.json({ products: [], totalPages: 0, currentPage: 1, totalProducts: 0 });
      }
    }

    if (req.query.price_min || req.query.price_max) {
      matchStage.price = {};
      if (req.query.price_min) matchStage.price.$gte = parseInt(req.query.price_min, 10);
      if (req.query.price_max) matchStage.price.$lte = parseInt(req.query.price_max, 10);
    }

    if (req.query.rating) {
      matchStage.rating = { $gte: parseInt(req.query.rating, 10) };
    }

    pipeline.push({ $match: matchStage });

    // --- 3. Sorting ---
    // FIX: Updated sorting logic to handle sortBy and order, prioritizing search score
    let sortStage = { $sort: { createdAt: -1 } }; // Default sort is newest

    if (req.query.search) {
      // If there's a search query, always sort by relevance (score)
      sortStage = { $sort: { score: -1 } };
    } else if (req.query.sortBy) {
      // Otherwise, use the sortBy and order parameters from the frontend
      const order = req.query.order === 'asc' ? 1 : -1;
      sortStage = { $sort: { [req.query.sortBy]: order } };
    }
    pipeline.push(sortStage);


    // --- 4. Pagination + Populate ---
    pipeline.push({
      $facet: {
        products: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "category" } },
          { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
          { $lookup: { from: "stores", localField: "store", foreignField: "_id", as: "store" } },
          { $unwind: { path: "$store", preserveNullAndEmptyArrays: true } }
        ],
        pagination: [{ $count: "total" }]
      }
    });

    const results = await Product.aggregate(pipeline);

    const products = results[0]?.products || [];
    const totalProducts = results[0]?.pagination[0]?.total || 0;
    const totalPages = Math.ceil(totalProducts / limit);

    res.json({ products, currentPage: page, totalPages, totalProducts });

  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Server Error" });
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

// --- NEW: autocomplete suggestions ---
export const getSuggestions = async (req, res) => {
  try {
    const query = req.query.query;
    if (!query || query.length < 2) {
      return res.json({ suggestions: [] });
    }

    const results = await Product.aggregate([
      {
        $search: {
          index: "default",
          autocomplete: {
            query,
            path: "name",
            fuzzy: { maxEdits: 1 }  // typo tolerance
          }
        }
      },
      { $limit: 5 },
      { $project: { name: 1, _id: 0 } }
    ]);

    const suggestions = results.map(r => r.name);
    res.json({ suggestions });

  } catch (error) {
    console.error("Error fetching suggestions:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

