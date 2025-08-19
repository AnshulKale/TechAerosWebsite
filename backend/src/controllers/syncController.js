// This controller handles the logic for bulk-syncing data to Algolia.
import Product from '../models/productModel.js';
import { 
  algoliaClient, 
  indexName, 
  transformProductForAlgolia, 
  bulkSyncProductsToAlgolia, 
  clearAlgoliaIndex 
} from '../utils/algoliaService.js';

/**
 * @desc    Sync all products from MongoDB to Algolia
 * @route   POST /api/sync/products
 * @access  Private (we will protect this route)
 */
const syncAllProducts = async (req, res) => {
  try {
    console.log('Starting product sync to Algolia...');

    // 1. Fetch all products from MongoDB. We must populate the related data
    //    to get the names for filtering (e.g., category name, store name).
    const allProducts = await Product.find({})
      .populate('category')
      .populate('store')
      .exec();

    if (!allProducts || allProducts.length === 0) {
      return res.status(200).json({ message: 'No products found in database to sync.' });
    }

    // 2. Transform each product into the flat structure Algolia needs.
    const objectsToSave = allProducts
      .map(transformProductForAlgolia)
      .filter(Boolean); // Filter out any null results from the transformer

    console.log(`Found ${allProducts.length} total products, ${objectsToSave.length} valid for indexing`);

    if (objectsToSave.length === 0) {
        return res.status(200).json({ 
          success: true,
          message: 'All products were skipped due to incomplete data. Please ensure products have valid category and store references.' 
        });
    }

    // 3. Clear the existing Algolia index to ensure a clean slate.
    console.log(`Clearing Algolia index '${indexName}'...`);
    try {
      await clearAlgoliaIndex();
    } catch (clearError) {
      console.log('Warning: Could not clear index, continuing with sync...');
    }

    // 4. Save the new objects to the Algolia index using bulk operation.
    console.log(`Pushing ${objectsToSave.length} products to Algolia...`);
    await bulkSyncProductsToAlgolia(allProducts.filter(product => 
      transformProductForAlgolia(product) !== null
    ));

    console.log('Product sync completed successfully.');
    res.status(200).json({
      success: true,
      message: `Successfully indexed ${objectsToSave.length} products out of ${allProducts.length} total products.`,
      stats: {
        total: allProducts.length,
        indexed: objectsToSave.length,
        skipped: allProducts.length - objectsToSave.length
      }
    });

  } catch (error) {
    console.error('Error during Algolia product sync:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during sync.',
      error: error.message 
    });
  }
};

/**
 * @desc    Get sync status and index statistics
 * @route   GET /api/sync/status
 * @access  Private
 */
const getSyncStatus = async (req, res) => {
  try {
    // Get index statistics
    const indexStats = await algoliaClient.getSettings({
      indexName
    });

    res.status(200).json({
      success: true,
      indexName,
      indexExists: true,
      message: 'Sync status retrieved successfully.'
    });

  } catch (error) {
    console.error('Error getting sync status:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error retrieving sync status.',
      error: error.message 
    });
  }
};

export { syncAllProducts, getSyncStatus };