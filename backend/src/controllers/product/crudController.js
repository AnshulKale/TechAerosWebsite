import asyncHandler from "express-async-handler";
import Product from "../../models/productModel.js";
import { verifyStoreOwnership, verifyProductOwnership, deleteFromR2 } from "../../utils/productUtils.js";
import pool from "../../config/db_sql.js";

/** 1. Create Draft Product -
 * !Route: POST /api/products/
 * This route allows an authenticated user to create a new product in "Unpublished" status. 
 * It expects the product name, category, storeId, and license in the request body. 
 * The controller first checks if the user owns the store they are trying to add a product to for security. If authorized, it creates a new Product document with the provided details and returns it in the 
 * response. This is the first step in the product creation flow, where the user creates a draft and then updates it with more details before publishing.
 * 
 */
export const createDraftProduct = asyncHandler(async (req, res) => {
  // license is optional at draft creation — defaults to 'standard' if omitted.
  // The frontend sends it as { tier, customText } after the schema change.
  const { name, category, storeId, license } = req.body;
  if (!name || !category || !storeId) {
    return res.status(400).json({ message: 'Name, category, and storeId are required.' });
  }

  // Security Check: Verify the logged-in user owns the store they are uploading to
  if (!await verifyStoreOwnership(storeId, req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to add products to this store.' });
  }

  // Build the license subdocument — accept { tier, customText } from the frontend,
  // or fall back to { tier: 'standard' } for drafts that don't specify one yet.
  const licenseDoc = license && typeof license === 'object' && license.tier
    ? { tier: license.tier, customText: license.customText || '' }
    : { tier: 'standard', customText: '' };

  const product = new Product({
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-').slice(0, 50) + '-' + Date.now(),
    category,
    store: storeId,
    status: "Unpublished",
    license: licenseDoc,
    description: 'Draft description',
    price: 0,
  });

  const createdProduct = await product.save();
      
  res.status(201).json(createdProduct);
});

/** 2. Update Product Details -
 * !Route: PUT /api/products/:id
 * Finds the product and checks if the logged in user owns it. If authorized, it updates the product details with the provided information in the request body. 
 * This route is used after the initial draft creation to fill in all the details before publishing. The user can update fields like description, price, tags, attributes, images, product files, status, license, subcategory, and thumbnail URL. 
 * It returns the updated product in the response.
 */
export const updateProductDetails = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized to update this product' });
  }

  const { name, description, price, category, tags, attributes, images, productFiles, status, license, subCategory, thumbnailUrl, youtubeUrls } = req.body;

  // When name changes: archive the current slug in previousSlugs and generate a new one.
  // This allows getProductBySlug to issue a redirect from old URLs to the new one.
  if (name !== undefined) {
    product.previousSlugs = [...(product.previousSlugs || []), product.slug];
    product.name = name;
    product.slug = name.toLowerCase().replace(/\s+/g, '-').slice(0, 50) + '-' + Date.now();
  }

  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = price;
  if (category !== undefined) product.category = category;
  if (tags !== undefined) product.tags = tags;
  if (attributes !== undefined) product.attributes = attributes;
  if (images !== undefined) product.images = images;
  // thumbnailUrl is set directly — the seller picks any image as thumbnail via the UI.
  if (thumbnailUrl !== undefined) product.thumbnailUrl = thumbnailUrl;
  if (productFiles !== undefined) product.productFiles = productFiles;
  if (license !== undefined) {
    // Accept { tier, customText } from the frontend. If the seller submits a
    // legacy ObjectId string (old data), ignore it and keep the existing value.
    if (license && typeof license === 'object' && license.tier) {
      product.license = { tier: license.tier, customText: license.customText || '' };
    }
  }
  if (status !== undefined) product.status = status;
  if (subCategory !== undefined) product.subCategory = subCategory;
  if (youtubeUrls !== undefined) product.youtubeUrls = youtubeUrls;
  const updatedProduct = await product.save();

      
  res.json(updatedProduct);
});

/** 3. Delete Product -
 * !Route: DELETE /api/products/:id
 * This route allows an authenticated user to delete a product they own. It first checks if the product exists and if the logged-in user owns the store that the product belongs to. If authorized, it deletes 
 * the product from MongoDB, and then proceeds to delete all associated files (product files and images) from the R2 bucket. It uses Promise.allSettled to attempt all deletions without failing if one of them 
 * fails, ensuring that we try to clean up as much as possible even if there are issues with some files.
 */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized to delete this product' });
  }

  // Block deletion entirely if the product has completed sales.
  // Buyers need both the product record (for order history) and the R2 files (for downloads).
  const { rows } = await pool.query(
    `SELECT 1 FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE oi.mongo_product_id = $1
       AND o.order_status = 'completed'
     LIMIT 1`,
    [product._id.toString()]
  );

  if (rows.length > 0) {
    return res.status(409).json({
      message: 'This product has existing sales and cannot be deleted. You can unpublish it instead to hide it from the store.',
    });
  }

  // No sales — safe to delete from MongoDB and R2
  await product.deleteOne();

  const deletePromises = [
    ...product.productFiles.map(pf => deleteFromR2(pf.filePath)),
    ...product.images.map(imgPath => deleteFromR2(imgPath)),
  ];
  await Promise.allSettled(deletePromises);

  res.json({ message: 'Product removed successfully' });
});


/** 4. Get Product for Edit -
 * !Route: GET /api/products/:id/edit
 * This route allows an authenticated user to fetch the details of a product they own for editing purposes. It first checks if the product exists and if the logged-in user owns the store that the product 
 * belongs to. If authorized, it returns the product details in the response, which can then be used to populate an edit form on the frontend. This route is separate from the public getProductBySlug route 
 * to ensure that only the owner can access the product details for editing,
 */
export const getProductForEdit = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  // Verify ownership
  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized to edit this product' });
  }

  res.json(product);
});


/**  5. Get My Store's Products -
 * !Route: GET /api/mystore/:storeId
 * This route allows an authenticated user to fetch all products that belong to their specified store. It first checks if the logged-in user owns the store specified by the storeId parameter. 
 * If authorized, it retrieves and returns all products associated with that store, sorted by creation date in descending order.
 */
export const getMyStoreProducts = asyncHandler(async (req, res) => {
  const { storeId } = req.params;

  // First, verify the user owns this store
  if (!await verifyStoreOwnership(storeId, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized to view these products.' });
  }

  // If they own the store, fetch only the fields the dashboard list needs
  const products = await Product.find({ store: storeId })
    .select('_id name slug price status thumbnailUrl createdAt')
    .sort({ createdAt: -1 })
    .lean();

  res.json(products);
});
