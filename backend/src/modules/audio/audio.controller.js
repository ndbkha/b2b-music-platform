const fs = require("node:fs");
const fsPromises = require("node:fs/promises");
const { finished } = require("node:stream/promises");
const TrackModel = require("../../models/track.model");
const SubscriptionModel = require("../../models/subscription.model");
const PackageOrders = require("../licensing/orders");
const { inspectMp3, resolveAudioPath, removeAudio } = require("./audio-file");
const { parseRange } = require("./range");
const media = require("../../config/private-media");

const uploadAudio = async (req, res) => {
    const file = req.file;
    let uploadedLocation;
    let trackCreated = false;
    const reject = async (message) => {
        if (file) await removeAudio(file.path);
        return res.status(400).json({ success: false, error: message });
    };

    try {
        const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
        const tierId = Number(req.body.tier_id);
        const discount = req.body.discount_percent === undefined ? 0 : Number(req.body.discount_percent);
        const previewStart = req.body.preview_start_seconds === undefined ? 30 : Number(req.body.preview_start_seconds);
        const previewDuration = req.body.preview_duration_seconds === undefined ? 15 : Number(req.body.preview_duration_seconds);
        const genre = req.body.genre === undefined ? "Acoustic / Lofi" : req.body.genre;
        const artistName = req.user.artist_name || req.user.full_name;

        if (!file || !title || title.length > 255 || !Number.isSafeInteger(tierId) || tierId <= 0 ||
            !Number.isFinite(discount) || discount < 0 || discount > 100 ||
            !Number.isSafeInteger(previewStart) || previewStart < 0 ||
            !Number.isSafeInteger(previewDuration) || previewDuration < 10 || previewDuration > 15 ||
            typeof genre !== "string" || genre.length > 100 ||
            typeof artistName !== "string" || !artistName.trim()) {
            return await reject("Thông tin bài nhạc không hợp lệ");
        }
        if (!/\.mp3$/i.test(file.originalname) || file.mimetype !== "audio/mpeg" || !(await inspectMp3(file.path))) {
            return await reject("Chỉ chấp nhận file MP3");
        }
        const tier = await TrackModel.findPricingTierById(tierId);
        if (!tier || !tier.is_active) return await reject("Hạng giá không hợp lệ");

        const rightsDeclaration = await require('../rights/service').validateSubmission(req.user.id,req.body);
        if (media.usesR2()) {
            const source = fs.createReadStream(file.path);
            try {
                uploadedLocation = await media.putPrivateFile("audio", file.filename, source, file.size);
            } finally {
                source.destroy();
                // Wait for a pending open/close before removing the temporary file.
                await finished(source, { cleanup: true }).catch(() => {});
            }
        }
        const track = await TrackModel.create({
            rightsDeclaration,
            artistId: req.user.id,
            artistName: artistName.trim(),
            tierId,
            title,
            genre,
            discountPercent: discount,
            previewStartSeconds: previewStart,
            previewDurationSeconds: previewDuration,
            audioR2Key: uploadedLocation ? media.keyFor(uploadedLocation, "audio") : `local/${file.filename}`,
            filePath: uploadedLocation || file.filename,
        });
        trackCreated = true;
        if (uploadedLocation) {
            try { await removeAudio(file.path); } catch (error) { console.error("Temporary audio cleanup failed:", error); }
        }
        return res.status(201).json({ success: true, track: { id: track.id, title: track.title, status: track.status } });
    } catch (error) {
        if (uploadedLocation && !trackCreated) {
            try { await media.deletePrivateFile(uploadedLocation, "audio"); } catch (cleanupError) { console.error("R2 audio cleanup failed:", cleanupError); }
        }
        if (file) {
            try { await removeAudio(file.path); } catch (cleanupError) { console.error("Audio cleanup failed:", cleanupError); }
        }
        console.error("Audio upload failed:", error);
        return res.status(error.status || 500).json({ success: false, error: error.status ? error.message : "Không thể tải bài nhạc lên" });
    }
};

const streamAudio = async (req, res) => {
    const trackId = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(trackId) || trackId > 2147483647) {
        return res.status(400).json({ success: false, error: "ID bài nhạc không hợp lệ" });
    }

    try {
        const track = await TrackModel.findById(trackId);
        const canPreview = req.user.role === "ADMIN" ||
            (req.user.role === "ARTIST" && Number(track?.artist_id) === Number(req.user.id));
        if (!track || (!canPreview && (track.status !== "APPROVED" || !track.rights_reviewed_at))) {
            return res.status(404).json({ success: false, error: "Bài nhạc không tồn tại" });
        }
        if (!canPreview) {
            if (req.user.role !== "BUSINESS") {
                return res.status(403).json({ success: false, error: "Bạn chỉ được nghe thử bài nhạc của mình" });
            }
            const license = await SubscriptionModel.findActiveSubscription(req.user.id, trackId);
            const now = Date.now();
            const validLegacyLicense = license && Number(license.user_id) === Number(req.user.id) &&
                Number(license.track_id) === trackId && license.status === "ACTIVE" &&
                new Date(license.start_date).getTime() <= now && new Date(license.end_date).getTime() > now;
            if (!validLegacyLicense && !(await PackageOrders.hasAccess(req.user.id, trackId))) {
                return res.status(403).json({ success: false, error: "Không có bản quyền phát bài nhạc" });
            }
        }

        if(!canPreview)await require('../licensing/leases').assertStream(req.user.id,trackId,req.headers['x-playback-device']);
        const isRemote = Boolean(media.keyFor(track.file_path, "audio"));
        const filePath = isRemote ? null : resolveAudioPath(track.file_path);
        let size;
        if (isRemote) {
            size = await media.sizeOf(track.file_path, "audio");
        } else if (filePath) {
            try {
                const info = await fsPromises.lstat(filePath);
                if (info.isFile()) size = info.size;
            } catch (error) {
                if (error.code !== "ENOENT") throw error;
            }
        }
        if (size === undefined || size === null) return res.status(404).json({ success: false, error: "Không tìm thấy file nhạc" });

        const range = parseRange(req.headers.range, size);
        res.set("Accept-Ranges", "bytes");
        if (range?.invalid) {
            return res.status(416).set("Content-Range", `bytes */${size}`).end();
        }
        if (range) {
            res.status(206).set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
        }
        res.set("Content-Type", "audio/mpeg");
        res.set("Cache-Control", "private, no-store");
        res.set("X-Content-Type-Options", "nosniff");
        const source = isRemote
            ? await media.readPrivateFile(track.file_path, "audio", range)
            : fs.createReadStream(filePath, range || undefined);
        res.set("Content-Length", range ? range.end - range.start + 1 : size);
        res.on("close", () => source.destroy());
        source.on("error", (error) => {
            if (res.destroyed) return;
            if (res.headersSent) return res.destroy(error);
            res.removeHeader("Content-Length");
            res.removeHeader("Content-Range");
            res.status(error.code === "ENOENT" ? 404 : 500).json({ success: false, error: "Không thể đọc file nhạc" });
        });
        source.pipe(res);
    } catch (error) {
        console.error("Audio stream failed:", error);
        if (!res.headersSent) {
            res.removeHeader("Content-Length");
            res.removeHeader("Content-Range");
            return res.status(error.status || 500).json({ success: false, error: error.status ? error.message : "Không thể phát bài nhạc" });
        }
        res.destroy(error);
    }
};

module.exports = { uploadAudio, streamAudio };
