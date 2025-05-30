import express from "express";
import {
  createAsset,
  getAllAssets,
  getAssetById,
  deleteAsset
} from "../controllers/assetController.js";

const router = express.Router();

router.post("/", createAsset);
router.get("/", getAllAssets);               
router.get("/:id", getAssetById);            
router.delete("/:id", deleteAsset);        

export default router;
