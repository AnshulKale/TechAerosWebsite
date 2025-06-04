//this is for the R2 Cloudfare
import { generatePresignedUrl } from "../utils/generatePresignedURL.js"
import { DeleteObjectCommand , ListObjectsV2Command, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import dotenv from "dotenv";
dotenv.config();

import r2 from "../utils/r2Client.js"
const BUCKET_NAME = process.env.R2_BUCKET;

export async function getUploadUrl(req, res) {
  try {
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: "Missing key parameter" });

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });

    res.json({ uploadUrl });
  } catch (error) {
    console.error("Upload URL error:", error);
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
};

export async function getDownloadUrl(req, res) {
  try {
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: "Missing key parameter" });

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const downloadUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });

    res.json({ downloadUrl });
  } catch (error) {
    console.error("Download URL error:", error);
    res.status(500).json({ error: "Failed to generate download URL" });
  }
};

export const deleteFile = async (req,res) => {
    try{
        const { key } = req.params;

        const command = new DeleteObjectCommand({
            Bucket: BUCKET_NAME,
            Key: key,
        });

        await r2.send(command);
        res.status(200).json({message: "File deleted successfully"});

    } catch (err) {

        console.error("Error deleting file:", err);
        res.status(500).json({ error: "Failed to delete file."});
    }
};

export const listFiles = async(req, res) => {
    try{
        const command = new ListObjectsV2Command({
            Bucket: BUCKET_NAME,
        });

        const response = await r2.send(command);
        const files = response.Contents.map(file => file.Key);

        res.status(200).json({ files });
    } catch (err) {
        console.error("Error listing files:", err);
        res.status(500).json({ error: "Failed to list files." });
    }
};