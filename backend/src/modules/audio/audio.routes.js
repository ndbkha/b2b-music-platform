const express = require("express");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");
const { audioUpload } = require("../../config/upload");
const controller = require("./audio.controller");

const router = express.Router();

router.post("/audio/upload", verifyAccessToken, requireRoles("ARTIST"), (req, res, next) => {
    audioUpload.single("audio")(req, res, (error) => {
        if (!error) return next();
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : error.code?.startsWith("LIMIT_") ? 400 : 500;
        return res.status(status).json({ success: false, error: status === 413 ? "File MP3 quá lớn" : "Upload không hợp lệ" });
    });
}, controller.uploadAudio);

router.get("/tracks/:id/stream", verifyAccessToken, requireRoles("BUSINESS", "ARTIST", "ADMIN"), controller.streamAudio);

module.exports = router;
