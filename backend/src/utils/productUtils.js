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

export const deleteFromR2 = async (key) => {
    const deleteCommand = new DeleteObjectCommand({
        Bucket : process.env.R2_BUCKET_NAME,
        Key: key
    });
    return r2.send(deleteCommand);
}