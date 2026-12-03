const fs = require("node:fs/promises");
const path = require("node:path");
const { audioUploadDir } = require("../../config/upload");

const LOCAL_MP3_NAME = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}\.mp3$/i;

const isMpegFrame = (header) => header[0] === 0xff && (header[1] & 0xe0) === 0xe0 &&
    (header[1] & 0x18) !== 0x08 && (header[1] & 0x06) === 0x02 &&
    (header[2] & 0xf0) !== 0xf0 && (header[2] & 0x0c) !== 0x0c;

const inspectMp3 = async (filePath) => {
    const file = await fs.open(filePath, "r");
    try {
        const header = Buffer.alloc(10);
        const { bytesRead } = await file.read(header, 0, header.length, 0);
        if (bytesRead < 4) return false;
        if (header.toString("ascii", 0, 3) !== "ID3") return isMpegFrame(header);
        if (bytesRead < 10 || header[3] < 2 || header[3] > 4 ||
            [header[6], header[7], header[8], header[9]].some((byte) => byte & 0x80)) return false;

        const tagSize = (header[6] << 21) | (header[7] << 14) | (header[8] << 7) | header[9];
        const frame = Buffer.alloc(4);
        const frameOffset = 10 + tagSize + (header[3] === 4 && (header[5] & 0x10) ? 10 : 0);
        const result = await file.read(frame, 0, frame.length, frameOffset);
        return result.bytesRead === 4 && isMpegFrame(frame);
    } finally {
        await file.close();
    }
};

const resolveAudioPath = (key) => {
    if (typeof key !== "string" || !LOCAL_MP3_NAME.test(key) || path.basename(key) !== key) return null;
    return path.join(audioUploadDir, key);
};

const removeAudio = (filePath) => fs.unlink(filePath);

module.exports = { inspectMp3, resolveAudioPath, removeAudio };
