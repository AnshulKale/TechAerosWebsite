import AttributeField from '../models/attributeFieldModel.js';

/**
 * @desc   Create a new attribute field
 * @route  POST /api/attributes
 * @access Private/Admin
 */
const createAttributeField = async (req, res) => {
  try {
    const { name, displayName, type, options } = req.body;

    const attributeExists = await AttributeField.findOne({ name });
    if (attributeExists) {
      return res.status(400).json({ message: 'Attribute with that name already exists' });
    }

    const attribute = new AttributeField({
      name,
      displayName,
      type,
      options,
    });

    const createdAttribute = await attribute.save();
    res.status(201).json(createdAttribute);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

export { createAttributeField };