const fs = require("node:fs");
const path = require("node:path");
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

module.exports = {
    upload,
    uploadDirectory,
    audioUploadDir,
    certUploadDir,
};
