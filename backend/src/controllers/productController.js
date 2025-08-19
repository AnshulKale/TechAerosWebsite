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
