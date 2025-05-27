import { GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl} from "@aws-sdk/s3-request-presigner"
import r2 from "./r2Client.js"

export const generatePresignedUrl = async (bucketName, KeyboardEvent, expiresIn = 60*60) => {
    const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
    });

    const signedUrl = await getSignedUrl(r2, command, { expiresIn });
    return signedUrl;
}
