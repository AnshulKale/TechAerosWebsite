import asyncHandler from 'express-async-handler';
import Store from '../models/storeModel.js';
import User from '../models/userModel.js';
import Product from '../models/productModel.js'; 
import Category from '../models/categoryModel.js'; 
import AttributeField from '../models/attributeFieldModel.js';


/** 1. CreateStore -
 * !Route: POST /api/stores
 * Create a new store for the authenticated user and update the user's document to include the new store ID.
 */
export const createStore = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const store = new Store({
    name,
    description,
    owner: req.user._id,
  });

  const createdStore = await store.save();
  
  await User.findByIdAndUpdate(req.user._id, { $push: { stores: createdStore._id } });

  res.status(201).json(createdStore);
});

/** 2. GetMyStores -
 * !Route: GET /api/stores/mystores
 * Fetch all stores owned by the authenticated user. This route is protected and requires authentication. It returns a list of stores that belong to the user making the request. Each store includes its name, 
 * slug, description, and other relevant details. If the user has no stores, it returns an empty array.
 */
export const getMyStores = asyncHandler(async (req, res) => {
  const stores = await Store.find({ owner: req.user._id });
  res.json(stores);
});

/** 3. UpdateMyStore -
 * !Route: PATCH /api/stores/:id
 * Update a store owned by the authenticated user. This route is protected and requires authentication. It checks if the store with the given ID exists and belongs to the authenticated user. 
 * If the store is found, it updates the store's name, description, banner URL, and avatar URL based on the data provided in the request body. The name field is only updated if a non-empty string is provided.
 */
export const updateMyStore = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
  if (!store) {
    return res.status(404).json({ message: 'Store not found or you do not have permission to edit it.' });
  }
  
  if(req.body.status === "active" && !store.paypalEmail && !req.body.paypalEmail) {
    return res.status(400).json({ message: 'You must add a PayPal email before activating your store.' });
  }

  const { name, description, bannerUrl, avatarUrl } = req.body;
  store.name = (name !== undefined && name !=="") ? name : store.name;
  store.description = description ?? store.description;
  store.bannerUrl = bannerUrl ?? store.bannerUrl;
  store.avatarUrl = avatarUrl ?? store.avatarUrl;
  store.status = req.body.status ?? store.status;
  store.paypalEmail = req.body.paypalEmail ?? store.paypalEmail;

  const updatedStore = await store.save();
  res.json(updatedStore);
});

/** 3. GetStoreBySlug -
 * !Route: GET /api/stores/:slug
 * Fetch a public store by its slug. This route is public and does not require authentication. It retrieves a store based on the slug provided in the URL. 
 * If a store with the specified slug exists, it returns the store's details, including its name, description, banner URL, avatar URL, and owner information (name). 
 * If no store is found with the given slug, it returns a 404 error with a message indicating that the store was not found.
 */
export const getStoreBySlug = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ slug: req.params.slug })
    .select('-paypalEmail')        // never expose seller's PayPal email publicly
    .populate('owner', 'name');

  if (!store) {
    return res.status(404).json({ message: 'Store not found.' });
  }
  res.json(store);
});


/** 4. GetStoreFilters -
 * !Route: GET /api/stores/:slug/filters
 * Fetch available filters (categories and attributes) for products in a specific store. This route is public and does not require authentication. It retrieves the store based on the slug provided in the URL, 
 * then finds all products that belong to that store and are published.
*/ 
export const getStoreFilters = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ slug: req.params.slug });
  if (!store) {
    return res.status(404).json({ message: 'Store not found' });
  }
  // Find all products that belong to this store
  const productsInStore = await Product.find({ store: store._id, status: "Published" });
  if (productsInStore.length === 0) {
    return res.json({ categories: [], attributes: [] });
  }
  // Get all unique category IDs from these products
  const categoryIds = [...new Set(productsInStore.map(p => p.category.toString()))];
  const categories = await Category.find({ '_id': { $in: categoryIds } }).select('name slug parent');
  
  // Get all unique attribute field names used by these products
  const attributeNames = [...new Set(productsInStore.flatMap(p => Array.from(p.attributes.keys())))];
  const attributes = await AttributeField.find({ 'name': { $in: attributeNames } });
  
  res.json({ categories, attributes });
});


/** 5. DeleteStore -
 * !Route: DELETE /api/stores/:id
 * Deletes a store owned by the authenticated user. If the store has products,
 * a transferToStoreId must be provided in the request body — all products will
 * be moved to that store (which the user must also own) before deletion.
 * If no products exist, the store is deleted immediately.
 */
export const deleteStore = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
  if (!store) {
    return res.status(404).json({ message: 'Store not found or you do not have permission to delete it.' });
  }

  const { transferToStoreId } = req.body;
  const productCount = await Product.countDocuments({ store: store._id });

  if (productCount > 0) {
    if (!transferToStoreId) {
      return res.status(400).json({
        message: `This store has ${productCount} product(s). Pass a transferToStoreId to move them to another store, or delete them first.`,
      });
    }
    // Verify the user owns the target store before transferring.
    const targetStore = await Store.findOne({ _id: transferToStoreId, owner: req.user._id });
    if (!targetStore) {
      return res.status(403).json({ message: 'Target store not found or you do not own it.' });
    }
    await Product.updateMany({ store: store._id }, { $set: { store: transferToStoreId } });
  }

  await Store.findByIdAndDelete(store._id);
  await User.findByIdAndUpdate(req.user._id, { $pull: { stores: store._id } });

  res.json({ message: 'Store deleted successfully.' });
});