const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const root = fs.mkdtempSync(path.join(os.tmpdir(), "rights-storage-test-"));
process.env.UPLOAD_DIR = root;
process.env.MEDIA_STORAGE = "r2";
process.env.R2_BUCKET_NAME = "test-rights";
const db = require("../src/config/db");
const { r2Client } = require("../src/config/storage");
const originalQuery = db.query, originalSend = r2Client.send;
const objects = new Map();
let document, failInsert, reads;
const servicePath = require.resolve("../src/modules/rights/service");
const service = () => require(servicePath);
const pdf = Buffer.from("%PDF-1.7 private evidence");
const file = { originalname: "evidence.pdf", mimetype: "application/pdf", buffer: pdf };

beforeEach(() => {
    objects.clear(); document = null; failInsert = false; reads = 0;
    db.query = async (sql, values) => {
        if (sql.startsWith("INSERT INTO rights_documents")) {
            if (failInsert) throw new Error("database unavailable");
            document = { id: values[0], owner: values[1], file_name: values[2] };
            return { rows: [] };
        }
        if (sql.startsWith("SELECT d.file_name")) {
            return { rows: document && (values[1] || values[2] === document.owner) ? [document] : [] };
        }
        throw new Error("Unexpected database operation");
    };
    r2Client.send = async command => {
        const { Key, Body } = command.input;
        switch (command.constructor.name) {
            case "PutObjectCommand": objects.set(Key, Buffer.from(Body)); return {};
            case "DeleteObjectCommand": objects.delete(Key); return {};
            case "HeadObjectCommand":
                if (!objects.has(Key)) throw { $metadata: { httpStatusCode: 404 } };
                return { ContentLength: objects.get(Key).length };
            case "GetObjectCommand": reads++; return { Body: Readable.from([objects.get(Key)]) };
            default: throw new Error("Unexpected storage operation");
        }
    };
});
after(async () => {
    db.query = originalQuery; r2Client.send = originalSend;
    await db.pool.end();
    fs.rmSync(root, { recursive: true, force: true });
});

test("private PDF survives a service reload and is readable only by its owner or admin", async () => {
    const saved = await service().saveDocument(1, file);
    assert.equal(saved.id, document.id);
    assert.match(document.file_name, /^r2:\/\/test-rights\/rights\//);
    assert.equal(fs.existsSync(path.join(root, "rights")), false);
    delete require.cache[servicePath];
    await assert.rejects(service().openDocument(42, { id: 2, role: "ARTIST" }), { status: 404 });
    assert.equal(reads, 0);
    for (const user of [{ id: 1, role: "ARTIST" }, { id: 3, role: "ADMIN" }]) {
        const { source, size } = await service().openDocument(42, user);
        const chunks = [];
        for await (const chunk of source) chunks.push(chunk);
        assert.equal(size, pdf.length);
        assert.deepEqual(Buffer.concat(chunks), pdf);
    }
    objects.clear();
    await assert.rejects(service().openDocument(42, { id: 1, role: "ARTIST" }), { status: 404 });
});

test("invalid evidence never reaches storage and failed database inserts remove orphaned PDFs", async () => {
    await assert.rejects(service().saveDocument(1, { ...file, buffer: Buffer.from("not pdf") }), { status: 400 });
    assert.equal(objects.size, 0);
    failInsert = true;
    await assert.rejects(service().saveDocument(1, file), /database unavailable/);
    assert.equal(objects.size, 0);
});

test("PDF download endpoint keeps authentication, ownership and attachment headers", async () => {
    const express = require("express");
    const jwt = require("jsonwebtoken");
    const users = require("../src/models/user.model");
    const originalFind = users.findById;
    users.findById = async id => ({ id: Number(id), role: id === "3" ? "ADMIN" : "ARTIST", is_active: true });
    await service().saveDocument(1, file);
    const app = express();
    app.use("/api/v1", require("../src/modules/licensing/routes"));
    const server = app.listen(0, "127.0.0.1");
    try {
        await new Promise((resolve, reject) => { server.once("listening", resolve); server.once("error", reject); });
        const url = `http://127.0.0.1:${server.address().port}/api/v1/tracks/42/rights-document`;
        const download = id => fetch(url, { headers: id ? {
            Authorization: `Bearer ${jwt.sign({ sub: String(id) }, process.env.JWT_SECRET || "local-development-secret")}`,
        } : {} });
        assert.equal((await download()).status, 401);
        assert.equal((await download(2)).status, 404);
        for (const id of [1, 3]) {
            const response = await download(id);
            assert.equal(response.status, 200);
            assert.equal(response.headers.get("content-disposition"), 'attachment; filename="rights-42.pdf"');
            assert.match(response.headers.get("content-type"), /application\/pdf/);
            assert.equal(response.headers.get("x-content-type-options"), "nosniff");
            assert.deepEqual(Buffer.from(await response.arrayBuffer()), pdf);
        }
    } finally {
        users.findById = originalFind;
        await new Promise(resolve => server.close(resolve));
    }
});

test("approval checks durable PDF availability before changing rights or royalty records", async () => {
    const saved = await service().saveDocument(1, file);
    const track = { id: 42, auth_doc_id: saved.id, rights_attested_at: new Date(), rights_clearance_type: "in_house",
        rights_splits: [{ user_id: 1, right_type: "copyright", share_bps: 5000 }, { user_id: 1, right_type: "related_rights", share_bps: 5000 }] };
    let writes = 0;
    const client = { query: async () => { writes++; return { rows: [] }; } };
    await service().approve(client, track, 3, true);
    assert.ok(writes > 0);
    writes = 0;
    objects.clear();
    await assert.rejects(service().approve(client, track, 3, true), { status: 409 });
    assert.equal(writes, 0);
});
