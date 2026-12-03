const { v2: cloudinary } = require("cloudinary");
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "demo",
    api_key: process.env.CLOUDINARY_API_KEY || "",
    api_secret: process.env.CLOUDINARY_API_SECRET || "",
    secure: true,
});

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID || "";
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || "music-b2b-audio";

const r2Client = new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
    },
});

const uploadThumbnailToCloudinary = (fileBuffer, folder = "music-b2b/thumbnails") => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "image" }, (error, result) => {
            if (error) return reject(error);
            resolve({
                thumbnail_url: result.secure_url,
                thumbnail_public_id: result.public_id,
            });
        });
        stream.end(fileBuffer);
    });
};

const deleteThumbnailFromCloudinary = async (publicId) => {
    if (!publicId) return null;
    return cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};

const uploadAudioToR2 = async (r2Key, fileBuffer, mimeType = "audio/mpeg") => {
    const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: r2Key,
        Body: fileBuffer,
        ContentType: mimeType,
    });
    await r2Client.send(command);
    return {
        audio_r2_key: r2Key,
        file_path: `r2://${R2_BUCKET_NAME}/${r2Key}`,
    };
};

const getAudioStreamFromR2 = async (r2Key, rangeHeader) => {
    const command = new GetObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: r2Key,
        Range: rangeHeader || undefined,
    });
    return r2Client.send(command);
};

const deleteAudioFromR2 = async (r2Key) => {
    if (!r2Key) return null;
    const command = new DeleteObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: r2Key,
    });
    return r2Client.send(command);
};

module.exports = {
    cloudinary,
    r2Client,
    R2_BUCKET_NAME,
    uploadThumbnailToCloudinary,
    deleteThumbnailFromCloudinary,
    uploadAudioToR2,
    getAudioStreamFromR2,
    deleteAudioFromR2,
};
