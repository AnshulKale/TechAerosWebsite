import Store from '../models/storeModel.js';
import User from '../models/userModel.js';

export const createStore = async (req, res) => {
  try {
    const { name, slug, description } = req.body;

    const slugExists = await Store.findOne({ slug });
    if (slugExists) {
      return res.status(400).json({ message: 'A store with that URL already exists. Please choose another.' });
    }

    const store = new Store({
      name,
      slug,
      description,
      owner: req.user._id,
    });

    const createdStore = await store.save();
    
    // Add the store to the user's list of stores
    await User.findByIdAndUpdate(req.user._id, { $push: { stores: createdStore._id } });

    res.status(201).json(createdStore);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

export const getMyStores = async (req, res) => {
  try {
    const stores = await Store.find({ owner: req.user._id });
    res.json(stores);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

export const updateMyStore = async (req, res) => {
  try {
    const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
    if (!store) {
      return res.status(404).json({ message: 'Store not found or you do not have permission to edit it.' });
    }
    
    const { name, description, bannerUrl, avatarUrl } = req.body;
    store.name = name ?? store.name;
    store.description = description ?? store.description;
    store.bannerUrl = bannerUrl ?? store.bannerUrl;
    store.avatarUrl = avatarUrl ?? store.avatarUrl;

    const updatedStore = await store.save();
    res.json(updatedStore);
  } catch (error) {
    res.status(500).json({ message: 'Error updating store' });
  }
};

/**
 * @desc   Fetch a single store by its slug for public viewing
 * @route  GET /api/stores/:slug
 * @access Public
 */
export const getStoreBySlug = async (req, res) => {
  try {
    const store = await Store.findOne({ slug: req.params.slug })
      .populate('owner', 'name'); // Populate the owner's name
      
    if (!store) {
      return res.status(404).json({ message: 'Store not found.' });
    }
    res.json(store);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};