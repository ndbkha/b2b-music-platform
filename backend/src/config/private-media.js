const { PutObjectCommand, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { r2Client, R2_BUCKET_NAME } = require("./storage");

const uuid = "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
const types = {
    audio: { name: new RegExp(`^${uuid}\\.mp3$`), mime: "audio/mpeg", max: 50 * 1024 * 1024 },
    rights: { name: new RegExp(`^${uuid}\\.pdf$`), mime: "application/pdf", max: 10 * 1024 * 1024 },
};
const usesR2 = () => {
    const mode = process.env.MEDIA_STORAGE || "local";
    if (!["local", "r2"].includes(mode)) throw new Error("MEDIA_STORAGE must be local or r2");
    return mode === "r2";
};
const assertStorageConfigured = () => {
    if (!usesR2()) return;
    for (const key of ["R2_BUCKET_NAME", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]) {
        if (!process.env[key]) throw new Error(`${key} is required for R2 media storage`);
    }
    if (!process.env.R2_ENDPOINT && !process.env.R2_ACCOUNT_ID) throw new Error("R2_ENDPOINT or R2_ACCOUNT_ID is required");
};
const keyFor = (location, kind) => {
    if (typeof location !== "string" || !types[kind]) return null;
    const prefix = `r2://${R2_BUCKET_NAME}/${kind}/`;
    if (!location.startsWith(prefix)) return null;
    const name = location.slice(prefix.length);
    return types[kind].name.test(name) ? `${kind}/${name}` : null;
};
const inputFor = (location, kind) => {
    const Key = keyFor(location, kind);
    if (!Key) throw new Error("Invalid private media location");
    return { Bucket: R2_BUCKET_NAME, Key };
};
async function putPrivateFile(kind, name, body, size) {
    if (!types[kind]?.name.test(name) || !Number.isSafeInteger(size) || size <= 0 || size > types[kind].max) {
        throw new Error("Invalid private media upload");
    }
    const location = `r2://${R2_BUCKET_NAME}/${kind}/${name}`;
    await r2Client.send(new PutObjectCommand({
        ...inputFor(location, kind), Body: body, ContentLength: size, ContentType: types[kind].mime,
    }));
    return location;
}
async function sizeOf(location, kind) {
    try {
        const result = await r2Client.send(new HeadObjectCommand(inputFor(location, kind)));
        if (!Number.isSafeInteger(result.ContentLength) || result.ContentLength <= 0 || result.ContentLength > types[kind].max) {
            throw new Error("Invalid private media size");
        }
        return result.ContentLength;
    } catch (error) {
        if (error.$metadata?.httpStatusCode === 404) return null;
        throw error;
    }
}
async function readPrivateFile(location, kind, range) {
    const result = await r2Client.send(new GetObjectCommand({
        ...inputFor(location, kind), ...(range ? { Range: `bytes=${range.start}-${range.end}` } : {}),
    }));
    return result.Body;
}
async function deletePrivateFile(location, kind) {
    await r2Client.send(new DeleteObjectCommand(inputFor(location, kind)));
}
module.exports = { usesR2, assertStorageConfigured, keyFor, putPrivateFile, sizeOf, readPrivateFile, deletePrivateFile };
