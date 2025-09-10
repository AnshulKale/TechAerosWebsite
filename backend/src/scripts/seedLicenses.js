import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import License from '../models/licenseModel.js';

dotenv.config();
connectDB();

const licenses = [
  {
    key: 'CC0-1.0',
    name: 'CC0 1.0 Universal (Public Domain Dedication)',
    url: 'https://creativecommons.org/publicdomain/zero/1.0/',
    description: 'The person who associated a work with this deed has dedicated the work to the public domain by waiving all of his or her rights to the work worldwide under copyright law.',
  },
  {
    key: 'CC-BY-4.0',
    name: 'Attribution 4.0 International',
    url: 'https://creativecommons.org/licenses/by/4.0/',
    description: 'You are free to share and adapt for any purpose, even commercially, as long as you give appropriate credit.',
  },
  {
    key: 'CC-BY-SA-4.0',
    name: 'Attribution-ShareAlike 4.0 International',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    description: 'You are free to share and adapt, but you must distribute your contributions under the same license as the original.',
  },
  {
    key: 'CC-BY-NC-4.0',
    name: 'Attribution-NonCommercial 4.0 International',
    url: 'https://creativecommons.org/licenses/by-nc/4.0/',
    description: 'You are free to share and adapt, but you may not use the material for commercial purposes.',
  },
  {
    key: 'CC-BY-ND-4.0',
    name: 'Attribution-NoDerivatives 4.0 International',
    url: 'https://creativecommons.org/licenses/by-nd/4.0/',
    description: 'You are free to share but not adapt the material. If you remix, transform, or build upon the material, you may not distribute the modified material.',
  },
  {
    key: 'CC-BY-NC-SA-4.0',
    name: 'Attribution-NonCommercial-ShareAlike 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    description: 'You can share and adapt for non-commercial purposes, as long as you credit the author and license your new creations under the identical terms.',
  },
  {
    key: 'CC-BY-NC-ND-4.0',
    name: 'Attribution-NonCommercial-NoDerivatives 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
    description: 'You can download and share the works, but you can’t change them in any way or use them commercially.',
  },
];

const importData = async () => {
  try {
    await License.deleteMany();
    await License.insertMany(licenses);
    console.log('Data Imported!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error}`);
    process.exit(1);
  }
};

importData();