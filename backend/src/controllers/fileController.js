import { generatePresignedUrl } from "../utils/generatePresignedURL.js"

export const getPresignedUrl = async (req, res) => {
    try{
        const { key } = req.query;
        if (!key) return res.status(400).json({ error: "Missing file key" });

        const signedUrl = await generatePresignedUrl(process.env.R2_BUCKET_NAME, key)
        return res.status(200).json({ url: signedUrl});
    }
    catch(err){
        console.error("Error generating signed URL: ", err);
        res.status(500).json({ error: "Failed to generate presigned URL"});
    }
};