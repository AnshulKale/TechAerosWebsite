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

  /** --- 1. $search (only if query present) ---
  ** If a search query is provided, we add a $search stage to the aggregation pipeline. This uses MongoDB Atlas Search to perform an autocomplete search on the product name, as well as a fuzzy text 
  ** search on the description and tags.
  */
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
                // Boost exact matches on the product name to rank them higher in results. This ensures that if a user types a product name correctly, it will appear above more loosely matched results.
                // This gives higher ranking for name than description and tags.
                score: { 
                  boost: { value: 3 } 
                },
                // Allow for minor typos in the product name to improve search robustness. Fuzzy search with maxEdits: 1 means it will match terms that are one edit away from the query, 
                // which helps catch common misspellings.
                fuzzy: { maxEdits: 1 }
              }
            },
            {
              // Fuzzy text search on description and tags to catch relevant products even if the query doesn't exactly match the name. This allows for more flexible searching, 
              // where users can find products based on keywords in the description or tags, even if they don't know the exact product name.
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

    // Add searchScore as numeric field so we can sort the results later
    pipeline.push({ 
      $addFields: { 
        score: { 
          $meta: "searchScore" 
        } 
      } 
    });
  }

  // --- 2. Filters ---
  const matchStage = { status: "Published" };

  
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
  let sortStage = { $sort: { createdAt: -1 } };
  if (req.query.query) {
    sortStage = { $sort: { score: -1 } };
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
        { $unwind: { path: "$store", preserveNullAndEmptyArrays: true } }
      ],
      pagination: [{ $count: "total" }]
    }
  });


  // Finally, we execute the aggregation pipeline. The results will contain the paginated products and the total count of matching products, which we use to calculate the total number of pages 
  // for pagination in the frontend.
  const results = await Product.aggregate(pipeline);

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
    })
    .populate('license')
    .lean();

  if (!product) {
    // Check if this is an old slug — if so, tell the frontend to redirect to the current one.
    const movedProduct = await Product.findOne({ previousSlugs: req.params.slug }).select('slug').lean();
    if (movedProduct) {
      return res.status(301).json({ redirect: true, newSlug: movedProduct.slug });
    }
    return res.status(404).json({ message: 'Product not found' });
  }

  res.json(product);
});

/** 3. Get Search Suggestions -
 * !Route: GET /api/products/suggestions?query=...
 * Returns up to 5 product name suggestions for the search bar.
 * Tries Atlas Search autocomplete first (requires a 'default' search index with
 * autocomplete configured on the 'name' field in the MongoDB Atlas dashboard).
 * Falls back to a case-insensitive regex query if Atlas Search is not set up.
 * Only returns Published products in both paths.
 */
export const getSuggestions = asyncHandler(async (req, res) => {
  const query = req.query.query;
  if (!query || query.length < 2) {
    return res.json({ suggestions: [] });
  }

  try {
    // Atlas Search path — fast, supports fuzzy matching
    const results = await Product.aggregate([
      {
        $search: {
          index: "default",
          autocomplete: { query, path: "name", fuzzy: { maxEdits: 1 } }
        }
      },
      { $match: { status: 'Published' } },
      { $limit: 5 },
      { $project: { name: 1, _id: 0 } }
    ]);
    return res.json({ suggestions: results.map(r => r.name) });
  } catch (_) {
    // Atlas Search index not configured — fall back to regex
    const results = await Product.find({
      name: { $regex: query, $options: 'i' },
      status: 'Published'
    })
      .select('name')
      .limit(5)
      .lean();
    return res.json({ suggestions: results.map(r => r.name) });
  }
});