// This file will contain all the helper functions for interacting with Algolia.
import { algoliasearch } from 'algoliasearch';
import dotenv from 'dotenv';

// Load environment variables from your .env file
dotenv.config();

// Initialize the Algolia client using your secret keys
const client = algoliasearch(
  process.env.ALGOLIA_APP_ID,
  process.env.ALGOLIA_ADMIN_KEY
);

// In Algolia v5, we don't initialize indices - we use the client directly with index names
const indexName = 'products';

/**
 * Transforms a product object from your MongoDB database into a flat,
 * search-friendly object for Algolia.
 * @param {object} product - The Mongoose product object, with category and store populated.
 * @returns {object|null} The transformed object for Algolia, or null if data is incomplete.
 */
function transformProductForAlgolia(product) {
  // We must have category and store data to create a useful search record.
  if (!product.category || !product.store) {
    console.warn(`Skipping product ${product._id}: missing populated category or store.`);
    return null;
  }

  // Your 'attributes' field is a Map. We convert it to a plain object.
  const flattenedAttributes = product.attributes ? Object.fromEntries(product.attributes) : {};

  // Construct the final object that will be saved in Algolia.
  // We flatten the structure for easier filtering on the frontend.
  return {
    objectID: product._id.toString(),
    name: product.name,
    slug: product.slug,
    price: product.price,
    tags: product.tags,
    isPublished: product.isPublished,
    
    // Flattened relational data for filtering
    category: product.category.name,
    storeName: product.store.name,

    // Flattened stats for sorting and display
    rating: product.stats.rating,
    sales: product.stats.sales,

    // Add all dynamic attributes as top-level properties (e.g., is_rigged, polygon_count)
    ...flattenedAttributes,

    // We keep the original creation date for sorting by "Newest"
    createdAt: product.createdAt.getTime(), // Store as a timestamp for sorting
  };
}

/**
 * Syncs a single product to Algolia. It will create or update the record.
 * @param {object} product - The Mongoose product object to sync.
 */
async function syncProductToAlgolia(product) {
  if (!product) return;

  const algoliaObject = transformProductForAlgolia(product);

  if (algoliaObject) {
    try {
      // In Algolia v5, use saveObject with indexName and body
      const { taskID } = await client.saveObject({
        indexName,
        body: algoliaObject,
      });
      
      // Optionally wait for the task to complete
      await client.waitForTask({ indexName, taskID });
      
      console.log(`Successfully synced product ${algoliaObject.objectID} to Algolia.`);
    } catch (error) {
      console.error(`Error syncing product ${product._id} to Algolia:`, error);
    }
  }
}

/**
 * Deletes a single product from the Algolia index.
 * @param {string} productId - The MongoDB ObjectId of the product to delete.
 */
async function deleteProductFromAlgolia(productId) {
  if (!productId) return;

  try {
    // In Algolia v5, use deleteObject with indexName and objectID
    const { taskID } = await client.deleteObject({
      indexName,
      objectID: productId.toString(),
    });
    
    // Optionally wait for the task to complete
    await client.waitForTask({ indexName, taskID });
    
    console.log(`Successfully deleted product ${productId} from Algolia.`);
  } catch (error) {
    console.error(`Error deleting product ${productId} from Algolia:`, error);
  }
}

/**
 * Bulk sync multiple products to Algolia.
 * @param {Array} products - Array of Mongoose product objects to sync.
 */
async function bulkSyncProductsToAlgolia(products) {
  if (!products || products.length === 0) return;

  const algoliaObjects = products
    .map(transformProductForAlgolia)
    .filter(obj => obj !== null);

  if (algoliaObjects.length === 0) return;

  try {
    // Use saveObjects for bulk operations
    const response = await client.saveObjects({
      indexName,
      objects: algoliaObjects,
    });
    
    console.log('Bulk save response:', response);
    
    // Wait for task completion if taskID is provided
    if (response && response.taskID) {
      await client.waitForTask({ indexName, taskID: response.taskID });
    }
    
    console.log(`Successfully synced ${algoliaObjects.length} products to Algolia.`);
    return response;
  } catch (error) {
    console.error('Error bulk syncing products to Algolia:', error);
    throw error;
  }
}

/**
 * Clear all objects from the Algolia index.
 */
async function clearAlgoliaIndex() {
  try {
    const response = await client.clearObjects({
      indexName,
    });
    
    console.log('Clear index response:', response);
    
    // Wait for task completion if taskID is provided
    if (response && response.taskID) {
      await client.waitForTask({ indexName, taskID: response.taskID });
    }
    
    console.log('Successfully cleared Algolia index.');
    return response;
  } catch (error) {
    console.error('Error clearing Algolia index:', error);
    throw error;
  }
}

/**
 * Search products in Algolia.
 * @param {string} query - The search query.
 * @param {object} options - Search options (filters, pagination, etc.).
 * @returns {Promise<object>} Search results.
 */
async function searchProducts(query, options = {}) {
  try {
    const searchParams = {
      indexName,
      query,
      ...options,
    };

    const { results } = await client.search({
      requests: [searchParams],
    });

    return results[0];
  } catch (error) {
    console.error('Error searching products in Algolia:', error);
    throw error;
  }
}

// Export the functions so they can be used in your controllers
export {
  client as algoliaClient,
  indexName,
  transformProductForAlgolia,
  syncProductToAlgolia,
  deleteProductFromAlgolia,
  bulkSyncProductsToAlgolia,
  clearAlgoliaIndex,
  searchProducts,
};