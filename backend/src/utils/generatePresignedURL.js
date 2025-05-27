import { GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl} from "@aws-sdk/s3-request-presigner"
import r2 from "./r2Client.js"

export const generatePresignedUrl = async (bucketName, key, expiresIn = 60*60) => {
    const command = new GetObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
    });

    const signedUrl = await getSignedUrl(r2, command, { expiresIn });
    return signedUrl;
};

export default generatePresignedUrl;
