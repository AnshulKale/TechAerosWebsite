import Product from '../models/productModel.js';
import Store from '../models/storeModel.js';
import Category from '../models/categoryModel.js';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
import { syncProductToAlgolia, deleteProductFromAlgolia } from '../utils/algoliaService.js';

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
        const productForSync = await Product.findById(createdProduct._id)
        .populate('category')
        .populate('store');
    
    await syncProductToAlgolia(productForSync);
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
            const productForSync = await Product.findById(updatedProduct._id)
            .populate('category')
            .populate('store');

        await syncProductToAlgolia(productForSync);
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
      category: { $exists: true, $ne: null } 
    };

    // --- SORTING AND PROJECTION LOGIC (THE FIX) ---
    let sortOption = { createdAt: -1 }; // Default sort
    let projection = {}; // Default projection (return all fields)

    // If a text search query exists, we MUST sort by relevance score.
    if (req.query.query) {
      query.$text = { $search: req.query.query };
      // Tell MongoDB to calculate a relevance score for each result
      projection = { score: { $meta: "textScore" } };
      // Tell MongoDB to sort by that relevance score
      sortOption = { score: { $meta: "textScore" } };
    } 
    // Otherwise, use the normal sorting from the URL
    else if (req.query.sort === 'price-asc') {
      sortOption = { price: 1 };
    } else if (req.query.sort === 'price-desc') {
      sortOption = { price: -1 };
    }
    // --- END OF FIX ---


    // --- Dynamic Filter Application (Your existing code is unchanged) ---
    if (req.query.categories) {
      const categorySlugs = req.query.categories.split(',');
      const categories = await Category.find({ slug: { $in: categorySlugs } });
      if (categories.length > 0) {
        query.category = { $in: categories.map(c => c._id) };
      }
    } else if (req.query.category) {
      const category = await Category.findOne({ slug: req.query.category });
      if (category) {
        const subcategories = await Category.find({ parent: category._id });
        const categoryIds = [category._id, ...subcategories.map(sub => sub._id)];
        if (category.parent) {
             query.category = category._id;
        } else {
             query.category = { $in: categoryIds };
        }
      } else {
        return res.json({ products: [], totalPages: 0, currentPage: 1 });
      }
    }

    if (req.query.exclude) {
        const excludeIds = req.query.exclude.split(',');
        query._id = { $nin: excludeIds };
    }

    if (req.query.price_min || req.query.price_max) {
      query.price = {};
      if (req.query.price_min) query.price.$gte = parseInt(req.query.price_min, 10) * 100;
      if (req.query.price_max) query.price.$lte = parseInt(req.query.price_max, 10) * 100;
    }

    if (req.query.rating) {
      query.rating = { $gte: parseInt(req.query.rating, 10) };
    }

    for (const key in req.query) {
        if (['page', 'limit', 'sort', 'category', 'categories', 'exclude', 'price_min', 'price_max', 'rating', 'query'].includes(key)) {
            continue;
        }
        const value = req.query[key];
        if (key.endsWith('_min')) {
            const attrName = key.replace('_min', '');
            const dbKey = `attributes.${attrName}`;
            if (!query[dbKey]) query[dbKey] = {};
            query[dbKey].$gte = parseInt(value, 10);
        } else if (key.endsWith('_max')) {
            const attrName = key.replace('_max', '');
            const dbKey = `attributes.${attrName}`;
            if (!query[dbKey]) query[dbKey] = {};
            query[dbKey].$lte = parseInt(value, 10);
        } 
        else if (value === 'true' || value === 'false') {
            const dbKey = `attributes.${key}`;
            query[dbKey] = value === 'true';
        }
        else {
            const dbKey = `attributes.${key}`;
            query[dbKey] = value;
        }
    }

    // --- Execute Query ---
    const products = await Product.find(query, projection) // Pass the projection here
      .populate('category', 'name slug')
      .populate({
        path: 'store',
        select: 'name slug',
        populate: {
          path: 'owner',
          select: 'name'
        }
      })
      .sort(sortOption) // Pass the dynamic sort option here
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