import asyncHandler from 'express-async-handler';
import Cart from '../models/cartModel.js';
import Product from '../models/productModel.js';

/** 1. GetCart —
 * !Route: GET /api/cart
 * Fetch the authenticated user's cart with all product details fully populated —
 * including each product's store, the store's owner, and the product's category.
 * Returns an array of product objects directly (not wrapped in cart items).
 * Returns an empty array if the user has no cart yet.
 * @access Private
 */
export const getCart = asyncHandler(async (req, res) => {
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
});

/** 2. AddToCart —
 * !Route: POST /api/cart/add
 * Add a product to the authenticated user's cart. First verifies the product exists.
 * If the user has no cart yet, one is created. If the item is already in the cart,
 * the request is silently ignored — no duplicates, no error.
 * @access Private
 */
export const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const productExists = await Product.exists({ _id: productId });
  if(!productExists) {
    return res.status(404).json({ message: 'Product does not exist' });
  }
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
});

/** 3. RemoveFromCart —
 * !Route: DELETE /api/cart/remove/:productId
 * Remove a specific product from the authenticated user's cart using its ID.
 * Uses .filter() to rebuild the items array without the target product.
 * If the cart doesn't exist or the item isn't in it, responds silently with no error.
 * @access Private
 */
export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart) {
    cart.items = cart.items.filter(i => i.product.toString() !== productId);
    await cart.save();
  }
  res.json({ message: 'Item removed from cart' });
});

/** 4. ClearCart —
 * !Route: DELETE /api/cart/clear
 * Empty the authenticated user's cart in a single atomic MongoDB operation using $set.
 * Used after a successful checkout to reset the cart without deleting the document.
 * @access Private
 */
export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
  res.json({ message: 'Cart cleared' });
});