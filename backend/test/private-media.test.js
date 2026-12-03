const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
process.env.R2_BUCKET_NAME = "test-private-media";
const { r2Client } = require("../src/config/storage");
const media = require("../src/config/private-media");
const originalSend = r2Client.send;
const originalMode = process.env.MEDIA_STORAGE;
afterEach(() => {
    r2Client.send = originalSend;
    if (originalMode === undefined) delete process.env.MEDIA_STORAGE;
    else process.env.MEDIA_STORAGE = originalMode;
});
const name = "0fe80d54-4d08-4fe9-8960-f7a009717b3b";

test("private object locations are scoped to the configured bucket and file type", () => {
    assert.equal(media.keyFor(`r2://test-private-media/audio/${name}.mp3`, "audio"), `audio/${name}.mp3`);
    for (const location of [
        `r2://another-bucket/audio/${name}.mp3`, `r2://test-private-media/rights/${name}.pdf`,
        `r2://test-private-media/audio/../${name}.mp3`, "https://example.com/audio.mp3", "file:///etc/passwd",
    ]) assert.equal(media.keyFor(location, "audio"), null);
});

test("R2 mode rejects missing credentials rather than using local files", () => {
    process.env.MEDIA_STORAGE = "r2";
    assert.throws(() => media.assertStorageConfigured(), /R2_/);
    process.env.MEDIA_STORAGE = "typo";
    assert.throws(() => media.usesR2(), /MEDIA_STORAGE/);
});

test("private uploads carry a content length, remain private, and return a durable location", async () => {
    let input;
    r2Client.send = async command => { input = command.input; return {}; };
    const bytes = Buffer.from("%PDF-1.7 evidence");
    const location = await media.putPrivateFile("rights", `${name}.pdf`, bytes, bytes.length);
    assert.equal(location, `r2://test-private-media/rights/${name}.pdf`);
    assert.equal(input.ContentType, "application/pdf");
    assert.equal(input.ContentLength, bytes.length);
    assert.equal(input.ACL, undefined);
    assert.equal(input.Body, bytes);
    await assert.rejects(media.putPrivateFile("rights", "../secret.pdf", bytes, bytes.length));
});

test("range reads reach R2 without exposing a public object URL", async () => {
    const location = `r2://test-private-media/audio/${name}.mp3`;
    r2Client.send = async command => {
        if (command.constructor.name === "HeadObjectCommand") return { ContentLength: 10 };
        assert.equal(command.input.Key, `audio/${name}.mp3`);
        assert.equal(command.input.Range, "bytes=2-5");
        return { Body: Readable.from([Buffer.from("2345")]) };
    };
    assert.equal(await media.sizeOf(location, "audio"), 10);
    const source = await media.readPrivateFile(location, "audio", { start: 2, end: 5 });
    const chunks = [];
    for await (const chunk of source) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString(), "2345");
});

test("missing objects return null but storage outages remain errors", async () => {
    const location = `r2://test-private-media/rights/${name}.pdf`;
    r2Client.send = async () => { throw { $metadata: { httpStatusCode: 404 } }; };
    assert.equal(await media.sizeOf(location, "rights"), null);
    r2Client.send = async () => { throw new Error("storage unavailable"); };
    await assert.rejects(media.sizeOf(location, "rights"), /storage unavailable/);
});
