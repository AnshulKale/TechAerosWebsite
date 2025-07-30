import mongoose from 'mongoose';

const attributeFieldSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  displayName: { type: String, required: true },
  type: { 
    type: String, 
    required: true, 
    // This enum has been expanded to allow all the types from your document.
    // This is the change that fixes the error.
    enum: [
        'Text',
        'Number',
        'Boolean',
        'Select',
        'Multi-select',
        'Textarea'
    ] 
  },
  options: [String]
});

const AttributeField = mongoose.model('AttributeField', attributeFieldSchema);
export default AttributeField;