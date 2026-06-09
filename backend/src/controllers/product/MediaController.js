import asyncHandler from "express-async-handler";
import Product from "../../models/productModel.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from "../../config/r2.js";
import { verifyProductOwnership, deleteFromR2 } from "../../utils/productUtils.js";
import pool from "../../config/db_sql.js";

// Returns true if the product has at least one completed sale in PostgreSQL.
const productHasSales = async (productId) => {
  const { rows } = await pool.query(
    `SELECT 1 FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE oi.mongo_product_id = $1
       AND o.order_status = 'completed'
     LIMIT 1`,
    [productId.toString()]
  );
  return rows.length > 0;
};


/** 1. Delete Product Image -
  * !Route: DELETE /api/products/:id/images
  * This route allows an authenticated user to delete a specific image from a product they own. It expects the image path in the request body. The controller first checks if the product exists and if the 
  * logged-in user owns the store that the product belongs to. If authorized, it deletes the specified image from the R2 bucket and then removes the image path from the product's 'images' array in MongoDB. 
  * If the deleted image was set as the thumbnail, it also updates the thumbnailUrl to either the next available image or clears it if there are no more images.
 */
export const deleteProductImage = asyncHandler(async (req, res) => {
  const { imagePath } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  // Images are display/marketing assets — always safe to delete regardless of sales.
  // Buyers purchased the downloadable files, not the images.
  product.images = product.images.filter(img => img !== imagePath);
  if (product.thumbnailUrl === imagePath) {
    product.thumbnailUrl = product.images[0] || '';
  }
  await product.save();

  await deleteFromR2(imagePath);

  res.status(200).json({ message: 'Image deleted successfully' });
});


/** 2. Delete Product File -
  * !Route: DELETE /api/products/:id/files
  * This route allows an authenticated user to delete a specific product file from a product they own. It expects the file path in the request body. The controller first checks if the product exists and if the 
  * logged-in user owns the store that the product belongs to. If authorized, it deletes the specified file from the R2 bucket and then removes the corresponding file object from the product's 'productFiles' 
  * array in MongoDB.
 */
export const deleteProductFile = asyncHandler(async (req, res) => {
  const { filePath } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  // If this product has sales, block deletion — buyers need their files downloadable.
  const hasSales = await productHasSales(product._id);
  if (hasSales) {
    return res.status(409).json({
      message: 'This product has existing sales. Files cannot be deleted to protect buyer access.',
    });
  }

  // No sales — safe to remove from MongoDB and R2
  product.productFiles = product.productFiles.filter(file => file.filePath !== filePath);
  await product.save();

  await deleteFromR2(filePath);

  res.status(200).json({ message: 'File deleted successfully', updatedFiles: product.productFiles });
});


/** 5. GenerateDownloadUrl —
 * !Route: POST /api/products/download-url
 * @desc Generates a 5-minute pre-signed R2 download URL for a product file.
 * Requires both filePath and productId. Access is granted in two cases:
 *   1. The user owns the store that the product belongs to (seller).
 *   2. The user has a completed order containing the product (buyer).
 * Returns 403 if neither condition is met.
 * @access Private
 */
export const generateDownloadUrl = asyncHandler(async (req, res) => {
  const { filePath, productId } = req.body;
  if (!filePath || !productId) {
    return res.status(400).json({ message: 'filePath and productId are required.' });
  }

  // Fetch the product and its store owner to check seller access.
  const product = await Product.findById(productId).populate('store', 'owner');
  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  const isSeller = product.store?.owner?.toString() === req.user._id.toString();

  if (!isSeller) {
    // Not the seller — check if the user has a completed purchase of this product.
    const { rows } = await pool.query(
      `SELECT oi.id FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.mongo_user_id = $1 AND oi.mongo_product_id = $2 AND o.order_status = 'completed'
         AND o.is_gifted = FALSE
       LIMIT 1`,
      [req.user._id.toString(), productId]
    );
    if (rows.length === 0) {
      return res.status(403).json({ message: 'You have not purchased this product.' });
    }
    // Mark as downloaded (unlocks gifting)
    await pool.query(
      `UPDATE order_items oi SET has_downloaded = TRUE
       FROM orders o
       WHERE oi.order_id = o.id
         AND o.mongo_user_id = $1 AND oi.mongo_product_id = $2
         AND o.order_status = 'completed' AND o.is_gifted = FALSE`,
      [req.user._id.toString(), productId]
    );
  }

  const formattedKey = filePath.replace(/^\/?cdn\//, '').replace(/^\/+/, '');

  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: formattedKey,
  });
  const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
  res.json({ downloadUrl });
});


/** 6. DownloadAllFiles —
 * !Route: GET /api/products/:id/download-files
 * Returns pre-signed R2 download URLs for every file attached to a product.
 * Access is granted to the store owner (seller) or any user with a completed
 * purchase of this product. Each URL expires in 5 minutes.
 * @access Private
 */
export const downloadAllFiles = asyncHandler(async (req, res) => {
  const productId = req.params.id;

  const product = await Product.findById(productId).populate('store', 'owner');
  if (!product) return res.status(404).json({ message: 'Product not found.' });

  const isSeller = product.store?.owner?.toString() === req.user._id.toString();

  if (!isSeller) {
    const { rows } = await pool.query(
      `SELECT oi.id FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.mongo_user_id = $1 AND oi.mongo_product_id = $2 AND o.order_status = 'completed'
         AND o.is_gifted = FALSE
       LIMIT 1`,
      [req.user._id.toString(), productId]
    );
    if (rows.length === 0) {
      return res.status(403).json({ message: 'You have not purchased this product.' });
    }
    // Mark as downloaded (unlocks gifting)
    await pool.query(
      `UPDATE order_items oi SET has_downloaded = TRUE
       FROM orders o
       WHERE oi.order_id = o.id
         AND o.mongo_user_id = $1 AND oi.mongo_product_id = $2
         AND o.order_status = 'completed' AND o.is_gifted = FALSE`,
      [req.user._id.toString(), productId]
    );
  }

  if (!product.productFiles || product.productFiles.length === 0) {
    return res.status(404).json({ message: 'This product has no downloadable files.' });
  }

  const files = await Promise.all(
    product.productFiles.map(async (file) => {

      const formattedKey = file.filePath.replace(/^\/?cdn\//, '').replace(/^\/+/, '');

      const command = new GetObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: formattedKey,
        ResponseContentDisposition: `attachment; filename="${encodeURIComponent(file.fileName)}"`,
      });
      const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
      return {
        fileName: file.fileName,
        downloadUrl,
        fileSize: file.fileSize,
        version: file.version,
      };
    })
  );

  res.json({ files });
});