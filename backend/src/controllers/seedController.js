import AttributeField from '../models/attributeFieldModel.js';
import Category from '../models/categoryModel.js';
import Role from '../models/roleModel.js';
/**
 * @desc   Automated seeding of all attributes and categories.
 * Creates attributes, then creates categories and links them.
 * @route  POST /api/seed/all
 * @access Private/Admin
 */
export const seedAll = async (req, res) => {
  try {
    const { attributes, categories } = req.body;

    if (!attributes || !categories) {
      return res.status(400).json({ message: 'Request body must contain both attributes and categories arrays.' });
    }

    // --- Step 1: Seed Attributes ---
    await AttributeField.deleteMany({});
    const createdAttributes = await AttributeField.insertMany(attributes);
    console.log(`${createdAttributes.length} attributes seeded.`);

    // Create a map of attribute name -> _id for easy lookup
    const attributeMap = new Map();
    createdAttributes.forEach(attr => {
      attributeMap.set(attr.name, attr._id);
    });

    // --- Step 2: Prepare and Seed Categories ---
    await Category.deleteMany({});
    const categoriesToCreate = categories.map(cat => {
      // Replace the array of attribute names with an array of their corresponding ObjectIds
      const attributeIds = cat.attributes.map(attrName => attributeMap.get(attrName)).filter(id => id); // filter(id => id) removes any undefineds
      
      return {
        name: cat.name,
        slug: cat.slug,
        applicableAttributes: attributeIds,
        // We store the parent's slug temporarily to link it later
        parentSlug: cat.parent || null 
      };
    });

    const createdCategories = await Category.insertMany(categoriesToCreate);
    console.log(`${createdCategories.length} categories seeded.`);
    
    // Create a map of category slug -> _id for easy lookup
    const categoryMap = new Map();
    createdCategories.forEach(cat => {
      categoryMap.set(cat.slug, cat._id);
    });

    // --- Step 3: Link Subcategories to Parents ---
    for (const categoryDoc of createdCategories) {
      // Find the original temporary parentSlug
      const originalData = categoriesToCreate.find(c => c.slug === categoryDoc.slug);
      if (originalData && originalData.parentSlug) {
        const parentId = categoryMap.get(originalData.parentSlug);
        if (parentId) {
          categoryDoc.parent = parentId;
          await categoryDoc.save();
        }
      }
    }
    console.log('Subcategories linked to parents.');

    res.status(201).json({ 
        message: `Successfully seeded ${createdAttributes.length} attributes and ${createdCategories.length} categories.`
    });

  } catch (error) {
    res.status(500).json({ message: "Automated seeding failed", error: error.message });
  }
};


export const seedRoles = async (req, res) => {
    try {
        await Role.deleteMany({});

        const roles = [
            { 
                name: 'admin', 
                permissions: [
                    // User Management
                    'MANAGE_ROLES', 

                    // Content & Store Management
                    'MANAGE_REPORTS', 
                    'MANAGE_PRODUCTS',
                    'MANAGE_CATEGORIES',
                    'MANAGE_ATTRIBUTES',
                    'MANAGE_OWN_STORE',

                    // Financial Management
                    'MANAGE_ORDERS',
                    'MANAGE_PAYOUTS',
                    
                    // High-level Actions
                    'DELETE_CONTENT', 
                    'BAN_USERS'
                ] 
            },
            { 
                name: 'moderator', 
                permissions: [
                    'MANAGE_REPORTS', 
                    'DELETE_CONTENT'
                ] 
            },
            { 
                name: 'creator', 
                permissions: [
                    // Permissions for creators to manage their own content
                    'MANAGE_OWN_PRODUCTS',
                    'MANAGE_OWN_STORE'
                ] 
            },
            { 
                name: 'user', 
                permissions: [] // Basic users have no special permissions
            },
        ];
        await Role.insertMany(roles);
        console.log('Roles seeded successfully');
        res.status(201).json({ message: 'Roles seeded successfully' });
    } catch (error) {
        console.error('Error seeding roles:', error);
        res.status(500).json({ message: 'Error seeding roles' });
    }
};