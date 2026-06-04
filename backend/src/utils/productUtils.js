import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import Store from '../models/storeModel.js';
import {r2} from '../config/r2.js';

export const verifyProductOwnership = async(product, userId) => {
    const store = await Store.findById(product.store);
    if(!store || !store.owner.equals(userId)) {
        return false;
    }
    return true;
};

export const verifyStoreOwnership = async(storeId, userId) => {
    const store = await Store.findById(storeId);
    if(!store || !store.owner.equals(userId)) {
        return false;
    }
    return true;
}; 

// Strip the /cdn/ rewrite prefix to get the actual R2 object key.
// Stored paths look like /cdn/stores/... but R2 keys are stores/...
const toR2Key = (path) => path.replace(/^\/?cdn\//, '').replace(/^\/+/, '');

export const deleteFromR2 = async (path) => {
    const key = toR2Key(path);
    const deleteCommand = new DeleteObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: key
    });
    return r2.send(deleteCommand);
};

// Given a main image path, derive and return the corresponding thumbnail path.
// e.g. /cdn/.../xxx-main.webp  →  /cdn/.../xxx-thumb.webp
export const toThumbPath = (mainPath) => mainPath.replace(/-main\.webp$/, '-thumb.webp');