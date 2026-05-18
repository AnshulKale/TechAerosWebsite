import Product from '../models/productModel.js';
import Store from '../models/storeModel.js';
import Category from '../models/categoryModel.js';
import { GetObjectCommand, DeleteObjectCommand  } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
import RawAnalyticsEvent from '../models/rawAnalyticsEventModel.js';
import pool from '../config/db_sql.js';

export const createDraftProduct = async (req, res) => {
  try {
    // It now expects the storeId from the frontend
    const { name, category, storeId, license } = req.body; 
    if (!name || !category || !storeId ||!license) {
      return res.status(400).json({ message: 'Name, category, storeId and license are required.' });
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
      license,
      description: 'Draft description',
      price: 0,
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
    const limit = parseInt(req.query.limit) || 20;
    const page = parseInt(req.query.page) || 1;

    const pipeline = [];

    // --- 1. $search (only if query present) ---
    if (req.query.query) {
      pipeline.push({
        $search: {
          index: "default",
          compound: {
            should: [
              {
                autocomplete: {
                  query: req.query.query,
                  path: "name",
                  score: { boost: { value: 3 } }, // boost "name"
                  fuzzy: { maxEdits: 1 }
                }
              },
              {
                text: {
                  query: req.query.query,
                  path: ["description", "tags"],
                  fuzzy: { maxEdits: 1 }
                }
              }
            ]
          }
        }
      });

      // Add score as numeric field so we can sort later
      pipeline.push({ $addFields: { score: { $meta: "searchScore" } } });
    }

    // --- 2. Filters ---
    const matchStage = { isPublished: true };

    
// It checks if a 'store' slug is provided in the URL and adds it to the filter.
    if (req.query.store) {
      const store = await Store.findOne({ slug: req.query.store });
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
      if (req.query.price_min) matchStage.price.$gte = parseInt(req.query.price_min, 10) * 100;
      if (req.query.price_max) matchStage.price.$lte = parseInt(req.query.price_max, 10) * 100;
    }

    if (req.query.rating) {
      matchStage.rating = { $gte: parseInt(req.query.rating, 10) };
    }

    pipeline.push({ $match: matchStage });

    // --- 3. Sorting ---
    let sortStage = { $sort: { createdAt: -1 } };
    if (req.query.query) {
      sortStage = { $sort: { score: -1 } }; // safe numeric sort
    } else if (req.query.sort === "price-asc") {
      sortStage = { $sort: { price: 1 } };
    } else if (req.query.sort === "price-desc") {
      sortStage = { $sort: { price: -1 } };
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
        select: 'name slug owner',
        populate: { 
          path: 'owner', 
          select: 'name avatarUrl' 
        }
      })
      .populate({
        path: 'subCategory',
        select: 'name slug applicableAttributes',
        populate: {
          path: 'applicableAttributes',
          model: 'AttributeField'
        }
      }).lean()
      .populate('license').lean();

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Error fetching product by slug:', error);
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
    res.status(500).json({ message: 'Server Error', error: error.message });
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
    res.status(500).json({ message: 'Server Error', error: error.message });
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
    res.status(500).json({ message: 'Server Error', error: error.message });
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
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

/**
 * @desc   Log a view for a product (fire-and-forget)
 * @route  POST /api/products/:productId/view
 * @access Public
 */
export const logProductView = async (req, res) => {
  try {
    const { productId } = req.params;
    // --- THIS IS THE FIX ---
    const { storeId, visitorId } = req.body; // 1. Get the visitorId from the request body

    if (!storeId) {
        return res.status(202).json({ message: 'Event accepted.' });
    }

    // 2. Log the event to PostgreSQL with the visitorId
    pool.query(
      'INSERT INTO analytics_events (type, product_id, store_id, visitor_id) VALUES ($1, $2, $3, $4)',
      ['view', productId, storeId, visitorId] // 3. Pass it to the query
    ).catch(err => console.error('Failed to log view event to PostgreSQL:', err));
    
    // Increment the lifetime viewCount on the Product model in Mongo
    Product.updateOne({ _id: productId }, { $inc: { viewCount: 1 } })
        .catch(err => console.error('Failed to increment view count:', err));

    res.status(202).json({ message: 'View accepted for processing.' });

  } catch (error) {
    console.error('Initial error in logProductView:', error);
    res.status(202).json({ message: 'View accepted for processing.', error: error.message });
  }
};