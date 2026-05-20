import asyncHandler from "express-async-handler";
import Product from "../../models/productModel.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from "../../config/r2.js";
import { verifyProductOwnership, deleteFromR2 } from "../../utils/productUtils.js";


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

  // Verify ownership
  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  // 1. Remove the image path from the product's 'images' array in MongoDB
  product.images = product.images.filter(img => img !== imagePath);
  
  // Also check if this was the thumbnail and clear it if so
  if (product.thumbnailUrl === imagePath) {
      product.thumbnailUrl = product.images[0] || ''; // Set to new first image or empty
  }

  await product.save();

  // 2. Delete the file from R2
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
  const { filePath } = req.body; // The path of the file to delete
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  // Verify ownership
  if (!await verifyProductOwnership(product, req.user._id)) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  // 1. Remove the file object from the product's 'productFiles' array
  product.productFiles = product.productFiles.filter(file => file.filePath !== filePath);
  
  await product.save();
 
  // 2. Delete the file from R2
  await deleteFromR2(filePath);
  
  res.status(200).json({ message: 'File deleted successfully', updatedFiles: product.productFiles });
});


/** 5. GenerateDownloadURL
 * !Route: POST /api/products/download-url
 * This route generates a pre-signed URL for securely downloading a product file from the R2 bucket. It expects the file path in the request body, and returns a URL that is valid for a short period of time 
 */
export const generateDownloadUrl = asyncHandler(async (req, res) => {
  const { filePath } = req.body;
  if (!filePath) {
    return res.status(400).json({ message: 'File path is required.' });
  }
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: filePath,
  });
  const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
  res.json({ downloadUrl });
});