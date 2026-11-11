const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "audio-test-"));
process.env.UPLOAD_DIR = root;
const { audioUploadDir } = require("../src/config/upload");
const { inspectMp3, resolveAudioPath, removeAudio } = require("../src/modules/audio/audio-file");
after(() => fs.rmSync(root, { recursive: true, force: true }));

test("accepts ID3 and MPEG audio frame headers only", async () => {
    const file = path.join(audioUploadDir, "fixture.mp3");
    for (const prefix of [Buffer.from([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0, 0, 0, 0xff, 0xfb, 0x90, 0x64]), Buffer.from([0xff, 0xfb, 0x90, 0x64])]) {
        fs.writeFileSync(file, prefix);
        assert.equal(await inspectMp3(file), true);
    }
    for (const prefix of [Buffer.from("ID3\0\0\0\0\0\0\0garbage"), Buffer.from([0xff, 0xfd, 0x90, 0x64]), Buffer.from("MZ"), Buffer.alloc(0)]) {
        fs.writeFileSync(file, prefix);
        assert.equal(await inspectMp3(file), false);
    }
    await removeAudio(file);
    assert.equal(fs.existsSync(file), false);
});

test("resolves only server-generated local MP3 basenames", () => {
    const name = "0fe80d54-4d08-4fe9-8960-f7a009717b3b.mp3";
    assert.equal(resolveAudioPath(name), path.join(audioUploadDir, name));
    for (const key of ["../secret.mp3", "/tmp/secret.mp3", "folder/secret.mp3", "local/" + name, "secret.wav", "secret.mp3", "C:\\secret.mp3"]) {
        assert.equal(resolveAudioPath(key), null);
    }
});
