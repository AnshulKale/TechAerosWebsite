import Store from '../models/storeModel.js';
import User from '../models/userModel.js';

/**
 * @desc   Create a new store
 * @route  POST /api/stores
 * @access Private/Admin
 */
export const createStore = async (req, res) => {
  try {
    const { name, slug } = req.body;

    // Check if a store with this slug already exists
    const storeExists = await Store.findOne({ slug });
    if (storeExists) {
      return res.status(400).json({ message: 'A store with that slug already exists.' });
    }

    const store = new Store({
      name,
      slug,
      owner: req.user._id, // Assign the logged-in user as the owner
    });

    const createdStore = await store.save();

    // Optional: Link this store back to the user document
    const user = await User.findById(req.user._id);
    user.store = createdStore._id;
    await user.save();

    res.status(201).json(createdStore);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};