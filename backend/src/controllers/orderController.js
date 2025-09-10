import Order from '../models/orderModel.js';
import Product from '../models/productModel.js';
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2 } from '../config/r2.js';
// We will create this model next

/**
 * @desc    Get logged in user's orders
 * @route   GET /api/orders/myorders
 * @access  Private
 */
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

export const generateSecureDownloadUrl = async (req, res) => {
    const { orderId, productId, filePath } = req.body;
    const userId = req.user._id;

    try {
        const order = await Order.findOne({ _id: orderId, user: userId });
        if (!order) {
            return res.status(404).json({ message: 'Order not found or you do not have permission.' });
        }

        const productInOrder = order.products.find(p => p.productId.toString() === productId);
        if (!productInOrder) {
            return res.status(404).json({ message: 'Product not found in this order.' });
        }

        const fileInProduct = productInOrder.productFiles.find(f => f.filePath === filePath);
        if (!fileInProduct) {
            return res.status(404).json({ message: 'File not found for this product.' });
        }

        const command = new GetObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: filePath,
        });

        // Generate a URL that expires in 5 minutes
        const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

        // Optional: Log the download
        // await DownloadHistory.create({ user: userId, product: productId, order: orderId, filePath });

        res.json({ downloadUrl });

    } catch (error) {
        console.error("Error generating download URL:", error);
        res.status(500).json({ message: 'Could not generate download URL' });
    }
};


export const createFakeOrder = async (req, res) => {
    const { productId } = req.body;
    const userId = req.user._id;

    if (!productId) {
        return res.status(400).json({ message: 'ProductId is required.' });
    }

    try {
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        const newOrder = new Order({
            user: userId,
            products: [
                {
                    productId: product._id,
                    name: product.name,
                    thumbnailUrl: product.thumbnailUrl,
                    price: product.price,
                    license: product.license,
                    productFiles: product.productFiles,
                },
            ],
            totalPrice: product.price,
            paymentResult: {
                id: `fake_txn_${Date.now()}`,
                status: 'COMPLETED',
                update_time: new Date().toISOString(),
                email_address: 'test-buyer@example.com',
            },
        });

        const createdOrder = await newOrder.save();
        res.status(201).json(createdOrder);

    } catch (error) {
        console.error("Error creating fake order:", error);
        res.status(500).json({ message: 'Could not create fake order.' });
    }
};
