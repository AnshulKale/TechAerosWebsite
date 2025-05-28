import express from "express"
import { getDownloadUrl, getUploadUrl, deleteFile, listFiles} from "../controllers/fileController.js"

const router = express.Router();

router.get("/upload-url", getUploadUrl)
router.get("/download-url", getDownloadUrl);
router.delete("/delete/:key", deleteFile);
router.get("/list",listFiles);

export default router;