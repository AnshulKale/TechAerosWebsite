//this is for the MongoDb Database
import Asset from "../models/Asset.js";
export const createAsset = async (req, res) => {
    try {
        const { title, description, fileKey, ownerId, price } = req.body;
        const newAsset = new Asset({ title, description, fileKey, ownerId, price });
        await newAsset.save();
        res.status(201).json({ success: true, asset: newAsset });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error creating asset", error });
    }
};

export const getAllAssets = async (req, res) => {
    try {
        const assets = await Asset.find();
        res.status(200).json({ success: true, assets });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error fetching assets", error });
    }
};

export const getAssetById = async (req, res) => {
    try {
        const asset = await Asset.findById(req.params.id);
        if (!asset) return res.status(404).json({ success: false, message: "Asset not found" });
        res.status(200).json({ success: true, asset });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error fetching asset", error });
    }
};

export const deleteAsset = async (req, res) => {
    try {
        const asset = await Asset.findByIdAndDelete(req.params.id);
        if (!asset) return res.status(404).json({ success: false, message: "Asset not found" });
        res.status(200).json({ success: true, message: "Asset deleted" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error deleting asset", error });
    }
};