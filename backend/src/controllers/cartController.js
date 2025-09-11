import Cart from '../models/cartModel.js';
import Product from '../models/productModel.js';

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
export const getCart = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate({
  path: 'items.product',
  model: 'Product',
  // We use an array to handle multiple lookups inside the product
  populate: [
    { path: 'store', model: 'Store', populate: { path: 'owner', model: 'User' } }, // Your existing line for the store
    { path: 'category', model: 'Category' }                                        // The NEW line for the category
  ]
});

  if (cart) {
    res.json(cart.items.map(i => i.product)); // Return just the populated product details
  } else {
    res.json([]); // No cart found, return empty array
  }
};

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Private
export const addToCart = async (req, res) => {
  const { productId } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart) {
    // Cart exists, check if item is already there
    const itemExists = cart.items.find(i => i.product.toString() === productId);
    if (!itemExists) {
      cart.items.push({ product: productId });
      await cart.save();
    }
  } else {
    // No cart for user, create one
    await Cart.create({
      user: req.user._id,
      items: [{ product: productId }],
    });
  }
  res.status(201).json({ message: 'Item added to cart' });
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:productId
// @access  Private
export const removeFromCart = async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart) {
    cart.items = cart.items.filter(i => i.product.toString() !== productId);
    await cart.save();
  }
  res.json({ message: 'Item removed from cart' });
};

// @desc    Clear user's cart
// @route   DELETE /api/cart/clear
// @access  Private
export const clearCart = async (req, res) => {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    res.json({ message: 'Cart cleared' });
};