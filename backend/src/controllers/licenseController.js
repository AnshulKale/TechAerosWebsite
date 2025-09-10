import License from '../models/licenseModel.js';

export const getLicenses = async (req, res) => {
  try {
    const licenses = await License.find({});
    res.json(licenses);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};