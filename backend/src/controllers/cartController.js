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
    // slug is the stable public identifier — no _id exposed to the client
    select: '-_id name slug price thumbnailUrl images store category',
    populate: [
      { path: 'store',     model: 'Store',    select: 'name slug -_id' },
      { path: 'category',  model: 'Category', select: 'name slug -_id' },
    ],
  });

  if (cart) {
    res.json(cart.items.map(i => i.product));
  } else {
    res.json([]);
  }
});

/** 2. AddToCart —
 * !Route: POST /api/cart/add
 * Accepts productSlug (not _id) so no internal MongoDB IDs are sent over the wire.
 * Looks up the product internally to get its _id for the cart items array.
 * @access Private
 */
export const addToCart = asyncHandler(async (req, res) => {
  const { productSlug } = req.body;
  const product = await Product.findOne({ slug: productSlug }, '_id');
  if (!product) {
    return res.status(404).json({ message: 'Product does not exist' });
  }
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart) {
    const itemExists = cart.items.find(i => i.product.toString() === product._id.toString());
    if (!itemExists) {
      cart.items.push({ product: product._id });
      await cart.save();
    }
  } else {
    await Cart.create({
      user: req.user._id,
      items: [{ product: product._id }],
    });
  }
  res.status(201).json({ message: 'Item added to cart' });
});

/** 3. RemoveFromCart —
 * !Route: DELETE /api/cart/remove/:slug
 * Accepts the product slug (not _id). Looks up the product internally to get its
 * _id for the cart filter — no MongoDB IDs exposed in the URL.
 * Responds silently with no error if the cart or item doesn't exist.
 * @access Private
 */
export const removeFromCart = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const product = await Product.findOne({ slug }, '_id');
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart && product) {
    cart.items = cart.items.filter(i => i.product.toString() !== product._id.toString());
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