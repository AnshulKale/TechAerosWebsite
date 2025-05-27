import express from "express"
import { getPresignedUrl} from "../controllers/fileController"

const router = express.Router();

router.get("/presigned-url", getPresignedUrl)

export default router;