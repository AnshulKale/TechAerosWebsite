import asyncHandler from "express-async-handler";
import Product from "../../models/productModel.js";
import Store from "../../models/storeModel.js";
import Category from "../../models/categoryModel.js";

/** 0. GetProductsByIds —
 * !Route: POST /api/products/metadata
 * Accepts an array of MongoDB product IDs and returns slim product metadata
 * (id, slug, name, thumbnailUrl, store name+slug) for the purchases page.
 * @access Private
 */
export const getProductsByIds = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: 'ids array is required.' });
  }
  const products = await Product.find({ _id: { $in: ids } })
    .populate('store', 'name slug')
    .select('_id slug name thumbnailUrl store')
    .lean();
  res.json(products);
});

/** 1. Get Products with Search, Filters, Sorting, and Pagination - Aggregation Pipeline
 * !Route: GET /api/products/
 */
export const getProducts = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const page = parseInt(req.query.page) || 1;

  const pipeline = [];

  // --- 1. Filters (+ optional full-text search) ---
  // We use MongoDB's built-in $text operator which uses the existing
  // `name_text_description_text` compound text index on the products collection.
  // This is faster than regex and works without Atlas Search.
  // If you later want autocomplete / fuzzy matching, create an Atlas Search index
  // in the Atlas dashboard and swap this block back to a $search stage.
  const matchStage = { status: "Published" };

  if (req.query.query) {
    matchStage.$text = { $search: req.query.query };
  }

  
  // It checks if a 'store' slug is provided and adds a filter for that store. This allows users to view products from a specific store by using the store's slug in the query parameters.
  if (req.query.store) {
    const store = await Store.findOne({ slug: req.query.store });
    if (store) {
      matchStage.store = store._id;
    } else {
      // If the store slug is invalid, return no products
      return res.json({ products: [], totalPages: 0, currentPage: 1, totalProducts: 0 });
    }
  }

  // It checks if a 'category' slug is provided and adds a filter for that category and its subcategories. This allows users to filter products by category, and if they select a parent category, 
  // it will include products from all its subcategories as well.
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

  // It checks for price range filters (price_min and price_max) and adds a filter for products within that price range. 
  // This allows users to narrow down their search results to products that fit their budget.
  if (req.query.price_min || req.query.price_max) {
    matchStage.price = {};
    if (req.query.price_min) matchStage.price.$gte = parseInt(req.query.price_min, 10) * 100;
    if (req.query.price_max) matchStage.price.$lte = parseInt(req.query.price_max, 10) * 100;
  }

  // It checks for a minimum rating filter and adds a filter for products with a rating greater than or equal to that value. This allows users to find higher-rated products.
  if (req.query.rating) {
    matchStage['stats.rating'] = { $gte: parseInt(req.query.rating, 10) };
  }

  pipeline.push({ $match: matchStage });

  // --- 3. Sorting ---
  // When a search query is present, sort by MongoDB text relevance score so the
  // best matches bubble up. Otherwise respect the user's chosen sort option.
  let sortStage = { $sort: { createdAt: -1 } };
  if (req.query.query) {
    sortStage = { $sort: { score: { $meta: "textScore" }, createdAt: -1 } };
  } else if (req.query.sort === "price-asc") {
    sortStage = { $sort: { price: 1 } };
  } else if (req.query.sort === "price-desc") {
    sortStage = { $sort: { price: -1 } };
  }
  pipeline.push(sortStage);

  // --- 4. Pagination + Populate ---
  // The $facet stage allows us to get both the paginated products and the total count of matching products in a single query. The 'products' facet applies the skip and limit for pagination, as well as 
  // lookups to populate the category and store details.
  pipeline.push({
    $facet: {
      products: [
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "category" } },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        { $lookup: { from: "stores", localField: "store", foreignField: "_id", as: "store" } },
        { $unwind: { path: "$store", preserveNullAndEmptyArrays: true } },
        // Strip sensitive store fields before sending to frontend
        { $project: { 'store.paypalEmail': 0, 'store.owner': 0 } }
      ],
      pagination: [{ $count: "total" }]
    }
  });


  let results = await Product.aggregate(pipeline);

  // If $text returned zero hits and a query was provided, it likely means the
  // user typed a partial word (e.g. "Pizz" instead of "Pizza"). Re-run using
  // regex so partial words still find products.
  const hitCount = results[0]?.pagination[0]?.total || 0;
  if (req.query.query && hitCount === 0) {
    const escaped = req.query.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regexMatchStage = { ...matchStage };
    delete regexMatchStage.$text;
    regexMatchStage.name = { $regex: escaped, $options: 'i' };

    const regexPipeline = [
      { $match: regexMatchStage },
      { $sort: { createdAt: -1 } },
      {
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
      }
    ];
    results = await Product.aggregate(regexPipeline);
  }

  const products = results[0]?.products || [];
  const totalProducts = results[0]?.pagination[0]?.total || 0;
  const totalPages = Math.ceil(totalProducts / limit);

  res.json({ products, currentPage: page, totalPages, totalProducts });
});

/** 2. Get Product by Slug - Public Route
 * !Route: GET /api/products/:slug
 * This route allows anyone to fetch the details of a single product using its slug. It populates the store information (including the owner's name and avatar), 
 * the subcategory (including its applicable attributes), and the license details.
*/
export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug })
    .populate('category', 'name slug')
    .populate({
      path: 'store',
      select: 'name slug owner avatarUrl',
      populate: {
        path: 'owner',
        select: 'name avatar',
        populate: { path: 'avatar' }
      }
    })
    .populate({
      path: 'subCategory',
      select: 'name slug applicableAttributes',
      populate: {
        path: 'applicableAttributes',
        model: 'AttributeField'
      }
    })
    .lean(); // license is now an embedded subdocument — no populate needed

  if (!product) {
    // Check if this is an old slug — if so, tell the frontend to redirect to the current one.
    const movedProduct = await Product.findOne({ previousSlugs: req.params.slug }).select('slug').lean();
    if (movedProduct) {
      return res.status(301).json({ redirect: true, newSlug: movedProduct.slug });
    }
    return res.status(404).json({ message: 'Product not found' });
  }

  // Build the owner avatar URL from the populated Asset document.
  // The User schema stores 'avatar' as an ObjectId ref to Asset, not a plain URL string.
  // We construct the URL here so the frontend just reads product.store.owner.avatarUrl.
  if (product.store?.owner?.avatar) {
    const avatarAsset = product.store.owner.avatar;
    const ext = avatarAsset.internalPath.split('.').pop();
    product.store.owner.avatarUrl = `${process.env.BASE_URL}/api/avatars/${avatarAsset.publicId}.${ext}`;
    delete product.store.owner.avatar; // Remove the raw Asset object — frontend doesn't need it
  }

  res.json(product);
});

/** 3. Get Search Suggestions -
 * !Route: GET /api/products/suggestions?query=...
 * Returns up to 5 product name suggestions for the search bar autocomplete.
 *
 * We intentionally use regex here instead of $text. $text is a full-word
 * tokenizer — "pizz" won't match "pizza" because "pizz" isn't a token.
 * Regex has no such restriction, so partial mid-word typing works instantly.
 * This is the right trade-off for autocomplete on a small-medium catalog.
 */
export const getSuggestions = asyncHandler(async (req, res) => {
  const query = req.query.query;
  if (!query || query.length < 2) {
    return res.json({ suggestions: [] });
  }

  // Escape any regex special chars the user might have typed (e.g. "(", ".")
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const results = await Product.find({
    name: { $regex: escaped, $options: 'i' },
    status: 'Published',
  })
    .select('name')
    .limit(5)
    .lean();

  return res.json({ suggestions: results.map(r => r.name) });
});