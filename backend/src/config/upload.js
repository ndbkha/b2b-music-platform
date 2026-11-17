const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const multer = require("multer");

const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || "uploads");
const audioUploadDir = path.join(uploadDirectory, "audio");
const certUploadDir = path.join(uploadDirectory, "certificates");

fs.mkdirSync(audioUploadDir, { recursive: true });
fs.mkdirSync(certUploadDir, { recursive: true });

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 },
});

const audioUpload = multer({
    storage: multer.diskStorage({
        destination: audioUploadDir,
        filename: (_req, _file, callback) => callback(null, `${crypto.randomUUID()}.mp3`),
    }),
    limits: { fileSize: 50 * 1024 * 1024, files: 1 },
});

module.exports = {
    upload,
    audioUpload,
    uploadDirectory,
    audioUploadDir,
    certUploadDir,
};
