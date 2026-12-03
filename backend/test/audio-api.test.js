const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const express = require("express");
const jwt = require("jsonwebtoken");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "audio-api-test-"));
process.env.UPLOAD_DIR = root;
const { audioUploadDir } = require("../src/config/upload");
const UserModel = require("../src/models/user.model");
const TrackModel = require("../src/models/track.model");
const SubscriptionModel = require("../src/models/subscription.model");
const routes = require("../src/modules/audio/audio.routes");

const PackageOrders = require('../src/modules/licensing/orders');
const originalPackageAccess = PackageOrders.hasAccess;
const Rights = require('../src/modules/rights/service');
const originalRightsValidation=Rights.validateSubmission;
const Leases=require('../src/modules/licensing/leases'),originalLeaseCheck=Leases.assertStream;
let packageAccess = false;
const originals = {
    findById: UserModel.findById,
    findTier: TrackModel.findPricingTierById,
    create: TrackModel.create,
    findTrack: TrackModel.findById,
    findSubscription: SubscriptionModel.findActiveSubscription,
};
const users = {
    1: { id: 1, role: "ARTIST", artist_name: "Studio", is_active: true },
    2: { id: 2, role: "BUSINESS", is_active: true },
    3: { id: 3, role: "ADMIN", is_active: true },
    4: { id: 4, role: "ARTIST", is_active: true },
};
let createArgs;
let failCreate = false;
let tierActive = true;
let streamedTrack;
let subscription;
let server;
let baseUrl;

before(async () => {
    Leases.assertStream=async()=>{};
    PackageOrders.hasAccess = async () => packageAccess;
    Rights.validateSubmission=async(user,body)=>require('../src/modules/rights/policy').validateDeclaration(body);
    UserModel.findById = async (id) => users[id] || null;
    TrackModel.findPricingTierById = async () => ({ id: 1, base_price: 100000, is_active: tierActive });
    TrackModel.create = async (values) => {
        if (failCreate) throw new Error("database unavailable");
        createArgs = values;
        return { id: 42, title: values.title, status: "PENDING", ...values };
    };
    TrackModel.findById = async () => streamedTrack ? {rights_reviewed_at:new Date(),...streamedTrack}:null;
    SubscriptionModel.findActiveSubscription = async () => subscription;
    const app = express();
    app.use("/api", routes);
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    Leases.assertStream=originalLeaseCheck;
    PackageOrders.hasAccess = originalPackageAccess;
    Rights.validateSubmission=originalRightsValidation;
    UserModel.findById = originals.findById;
    TrackModel.findPricingTierById = originals.findTier;
    TrackModel.create = originals.create;
    TrackModel.findById = originals.findTrack;
    SubscriptionModel.findActiveSubscription = originals.findSubscription;
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
});

const token = (id) => jwt.sign({ sub: String(id) }, process.env.JWT_SECRET || "local-development-secret");
const mp3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0, 0, 0, 0xff, 0xfb, 0x90, 0x64]);
const upload = (id, { bytes = mp3, name = "music.mp3", type = "audio/mpeg", title = "Music", tierId = "1", includeFile = true } = {}) => {
    const data = new FormData();
    data.append('rights_attested','true');data.append('rights_clearance_type','in_house');
    data.append('auth_doc_id','123e4567-e89b-42d3-a456-426614174000');
    data.append('rights_splits',JSON.stringify([{user_id:1,right_type:'copyright',share_bps:5000},{user_id:1,right_type:'related_rights',share_bps:5000}]));
    if (includeFile) data.append("audio", new Blob([bytes], { type }), name);
    if (title !== null) data.append("title", title);
    if (tierId !== null) data.append("tier_id", tierId);
    return fetch(`${baseUrl}/api/audio/upload`, {
        method: "POST",
        headers: id ? { Authorization: `Bearer ${token(id)}` } : {},
        body: data,
    });
};

const storedFiles = () => fs.readdirSync(audioUploadDir);

test("R2 uploads survive local cleanup, stream ranges with authorization, and roll back failed track creation", async () => {
    const { Readable } = require("node:stream");
    const { r2Client, R2_BUCKET_NAME } = require("../src/config/storage");
    const originalSend = r2Client.send;
    const originalReadStream = fs.createReadStream;
    const originalMode = process.env.MEDIA_STORAGE;
    const objects = new Map();
    let reads = 0;
    process.env.MEDIA_STORAGE = "r2";
    r2Client.send = async command => {
        const { Key, Body, Range } = command.input;
        switch (command.constructor.name) {
            case "PutObjectCommand": {
                const chunks = [];
                for await (const chunk of Body) chunks.push(chunk);
                objects.set(Key, Buffer.concat(chunks));
                return {};
            }
            case "DeleteObjectCommand": objects.delete(Key); return {};
            case "HeadObjectCommand": return { ContentLength: objects.get(Key).length };
            case "GetObjectCommand": {
                reads++;
                const bytes = objects.get(Key);
                const match = Range && /^bytes=(\d+)-(\d+)$/.exec(Range);
                return { Body: Readable.from([match ? bytes.subarray(Number(match[1]), Number(match[2]) + 1) : bytes]) };
            }
            default: throw new Error("Unexpected storage operation");
        }
    };
    try {
        assert.equal((await upload(1)).status, 201);
        assert.match(createArgs.filePath, new RegExp(`^r2://${R2_BUCKET_NAME}/audio/`));
        assert.equal(storedFiles().length, 0);
        assert.equal(objects.size, 1);
        streamedTrack = { id: 42, artist_id: 1, status: "APPROVED", file_path: createArgs.filePath };
        subscription = null;
        assert.equal((await stream(2)).status, 403);
        assert.equal(reads, 0);
        let response = await stream(1, "bytes=2-5");
        assert.equal(response.status, 206);
        assert.equal(response.headers.get("content-range"), `bytes 2-5/${mp3.length}`);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), mp3.subarray(2, 6));
        response = await stream(1, "bytes=999-");
        assert.equal(response.status, 416);
        assert.equal(reads, 1);
        failCreate = true;
        assert.equal((await upload(1)).status, 500);
        assert.equal(objects.size, 1);
        assert.equal(storedFiles().length, 0);
        failCreate = false;
        r2Client.send = async () => { throw new Error("R2 unavailable"); };
        // A rejected storage request can arrive before the local file has opened.
        fs.createReadStream = (filePath, options) => originalReadStream(filePath, {
            ...options, fs: {
                open: (...args) => setTimeout(() => fs.open(...args), 30),
                read: fs.read, close: fs.close,
            },
        });
        assert.equal((await upload(1)).status, 500);
        await new Promise(resolve => setTimeout(resolve, 60));
        assert.equal(storedFiles().length, 0);
    } finally {
        fs.createReadStream = originalReadStream;
        r2Client.send = originalSend;
        failCreate = false;
        if (originalMode === undefined) delete process.env.MEDIA_STORAGE;
        else process.env.MEDIA_STORAGE = originalMode;
        for (const file of storedFiles()) fs.rmSync(path.join(audioUploadDir, file));
    }
});

test("authentication and ARTIST role are required before upload parsing", async () => {
    assert.equal((await upload(null)).status, 401);
    assert.equal((await upload(2, { includeFile: false })).status, 403);
    assert.equal((await upload(3, { includeFile: false })).status, 403);
    assert.equal(storedFiles().length, 0);
});

test("ARTIST uploads an MP3 and creates a pending track owned by the token user", async () => {
    const response = await upload(1);
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.track.id, 42);
    assert.equal(body.track.status, "PENDING");
    assert.equal(createArgs.artistId, 1);
    assert.equal(createArgs.audioR2Key, `local/${createArgs.filePath}`);
    assert.match(createArgs.filePath, /^[a-f\d-]+\.mp3$/);
    assert.equal(storedFiles().length, 1);
    fs.rmSync(path.join(audioUploadDir, createArgs.filePath));
});

test("rejects non-MP3 extension, MIME, signature and missing metadata without leaving files", async () => {
    for (const options of [
        { name: "music.wav" }, { type: "audio/wav" }, { bytes: Buffer.from("not an MP3") },
        { title: null }, { tierId: null }, { includeFile: false },
    ]) {
        assert.equal((await upload(1, options)).status, 400);
        assert.equal(storedFiles().length, 0);
    }
});

test("rejects an inactive tier and removes abandoned files", async () => {
    tierActive = false;
    try {
        assert.equal((await upload(1)).status, 400);
        assert.equal(storedFiles().length, 0);
    } finally {
        tierActive = true;
    }
});

test("rejects oversized uploads without leaving files", async () => {
    const response = await upload(1, { bytes: Buffer.alloc(50 * 1024 * 1024 + 1, 0x42) });
    assert.equal(response.status, 413);
    assert.equal(storedFiles().length, 0);
});

test("removes file if creating the track fails", async () => {
    failCreate = true;
    const originalError = console.error;
    const logged = [];
    console.error = (...args) => logged.push(args);
    try {
        const response = await upload(1);
        assert.equal(response.status, 500);
        assert.doesNotMatch(JSON.stringify(await response.json()), /database unavailable/);
        assert.equal(logged.length, 1);
        assert.equal(storedFiles().length, 0);
    } finally {
        failCreate = false;
        console.error = originalError;
    }
});

const stream = (id, range, trackId = 42) => fetch(`${baseUrl}/api/tracks/${trackId}/stream`, {
    headers: {
        ...(id ? { Authorization: `Bearer ${token(id)}` } : {}),
        ...(range ? { Range: range } : {}),
    },
});

const setLicensedTrack = () => {
    const filePath = "0fe80d54-4d08-4fe9-8960-f7a009717b3b.mp3";
    fs.writeFileSync(path.join(audioUploadDir, filePath), mp3);
    streamedTrack = { id: 42, artist_id: 1, status: "APPROVED", file_path: filePath };
    subscription = { user_id: 2, track_id: 42, status: "ACTIVE", start_date: new Date(Date.now() - 60000), end_date: new Date(Date.now() + 60000) };
    return filePath;
};

test("artists preview only their own tracks and admins can review pending audio", async () => {
    const file = setLicensedTrack();
    try {
        subscription = null;
        for (const status of ["PENDING", "APPROVED", "REJECTED"]) {
            streamedTrack.status = status;
            for (const user of [1, 3]) {
                const response = await stream(user, "bytes=0-3");
                assert.equal(response.status, 206);
                assert.deepEqual(Buffer.from(await response.arrayBuffer()), mp3.subarray(0, 4));
            }
            assert.equal((await stream(4)).status, status === "APPROVED" ? 403 : 404);
        }
    } finally { fs.unlinkSync(path.join(audioUploadDir, file)); }
});

test("BUSINESS still needs an active license for an approved track", async () => {
    const file = setLicensedTrack();
    try {
        assert.equal((await stream(null)).status, 401);
        subscription = null;
        assert.equal((await stream(2)).status, 403);
        subscription = { user_id: 2, track_id: 42, status: "ACTIVE", start_date: new Date(Date.now() - 60000), end_date: new Date(Date.now() - 1000) };
        assert.equal((await stream(2)).status, 403);
        subscription.end_date = new Date(Date.now() + 60000);
        subscription.start_date = new Date(Date.now() + 1000);
        assert.equal((await stream(2)).status, 403);
        subscription.start_date = new Date(Date.now() - 60000);
        subscription.user_id = 5;
        assert.equal((await stream(2)).status, 403);
        subscription.user_id = 2;
        streamedTrack.status = "PENDING";
        assert.equal((await stream(2)).status, 404);
    } finally {
        fs.unlinkSync(path.join(audioUploadDir, file));
    }
});

test("streams only requested bytes and handles missing files and ranges", async () => {
    const file = setLicensedTrack();
    try {
        assert.equal((await stream(2, undefined, "not-id")).status, 400);
        let response = await stream(2, "bytes=2-5");
        assert.equal(response.status, 206);
        assert.equal(response.headers.get("content-range"), `bytes 2-5/${mp3.length}`);
        assert.equal(response.headers.get("content-length"), "4");
        assert.equal(response.headers.get("accept-ranges"), "bytes");
        assert.match(response.headers.get("content-type"), /audio\/mpeg/);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), mp3.subarray(2, 6));
        response = await stream(2);
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("content-length"), String(mp3.length));
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), mp3);
        response = await stream(2, "bytes=999-");
        assert.equal(response.status, 416);
        assert.equal(response.headers.get("content-range"), `bytes */${mp3.length}`);
        assert.equal((await response.arrayBuffer()).byteLength, 0);
        streamedTrack.file_path = "../secret.mp3";
        assert.equal((await stream(2)).status, 404);
        streamedTrack.file_path = file;
        fs.unlinkSync(path.join(audioUploadDir, file));
        assert.equal((await stream(2)).status, 404);
    } finally {
        fs.rmSync(path.join(audioUploadDir, file), { force: true });
    }
});

test('a licensed package permits an approved track without a legacy per-track subscription', async () => {
    streamedTrack = { id: 42, status: 'APPROVED', file_path: 'missing.mp3' };
    subscription = null;
    packageAccess = true;
    try {
        const response = await fetch(`${baseUrl}/api/tracks/42/stream`, {headers:{Authorization:`Bearer ${token(2)}`}});
        // Permission passed; a missing audio file still returns 404.
        assert.equal(response.status,404);
        assert.match((await response.json()).error,/file nhạc/);
    } finally { packageAccess = false; }
});
