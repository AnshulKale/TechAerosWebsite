import mongoose from 'mongoose';

const attributeFieldSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  displayName: { type: String, required: true },
  type: { 
    type: String, 
    required: true, 
    enum: ['Slider', 'Checkbox', 'Select', 'Text'] 
  },
  options: [String]
});

// The name 'AttributeField' here must match the 'ref' in the category model.
const AttributeField = mongoose.model('AttributeField', attributeFieldSchema);
export default AttributeField;