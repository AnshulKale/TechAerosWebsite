import AttributeField from '../models/attributeFieldModel.js';

/**
 * 1. CreateAttributeField —
 * !Route: POST /api/attributes
 * @desc Creates a new attribute field definition. These are attached to
 * categories to define what filters are available when browsing products
 * in that category (e.g. File Format, Polygon Count, Rigged).
 * options[] is required when type is Select or Multi-select.
 * @access Private — MANAGE_ATTRIBUTES permission required
 */
export const createAttributeField = async (req, res) => {
  try {
    const { name, displayName, type, options } = req.body;

    const attributeExists = await AttributeField.findOne({ name });
    if (attributeExists) {
      return res.status(400).json({ message: 'Attribute with that name already exists' });
    }

    const optionsExist = type === 'Select' || type === 'Multi-select';
    
    const attribute = new AttributeField({
      name,
      displayName,
      type,
      options : optionsExist ? options : undefined,
    });

    const createdAttribute = await attribute.save();
    res.status(201).json(createdAttribute);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

