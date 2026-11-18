const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const express = require("express");
const jwt = require("jsonwebtoken");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "certificates-api-test-"));
process.env.UPLOAD_DIR = root;
const { certUploadDir } = require("../src/config/upload");
const UserModel = require("../src/models/user.model");
const CertificateModel = require("../src/models/certificate.model");
const routes = require("../src/modules/certificates/certificates.routes");
const { signCertificateCode } = require("../src/modules/certificates/certificate-verify");

const originals = {
    findUser: UserModel.findById,
    findByOrder: CertificateModel.findByOrderBatchCode,
    findByCode: CertificateModel.findByCertificateCode,
    findForVerification: CertificateModel.findForVerification,
    findAllForAdmin: CertificateModel.findAllForAdmin,
    revoke: CertificateModel.revoke,
};
let listArgs;
let revokeArgs;
const users = {
    1: { id: 1, role: "ARTIST", is_active: true },
    2: { id: 2, role: "BUSINESS", is_active: true },
    3: { id: 3, role: "ADMIN", is_active: true },
    4: { id: 4, role: "BUSINESS", is_active: true },
};
const certificates = [
    {
        certificate_code: "CERT-202611-0001",
        order_batch_code: "ORD-202611-0001",
        user_id: 4,
        business_name: "Corner Coffee House - District 1 Branch",
        package_name: "License Package 01 Month - Track: Rain on the Old Town (Lofi Mix)",
        track_title: "Rain on the Old Town (Lofi Mix)",
        artist_name: "Sample Artist",
        total_amount: "100000.00",
        valid_from: new Date("2026-11-13T03:00:00Z"),
        valid_until: new Date("2026-12-13T03:00:00Z"),
        issued_at: new Date("2026-11-13T03:00:00Z"),
    },
];
let server;
let baseUrl;

before(async () => {
    UserModel.findById = async (id) => users[id] || null;
    CertificateModel.findByOrderBatchCode = async (code) =>
        certificates.find((c) => c.order_batch_code === code) || null;
    CertificateModel.findByCertificateCode = async (code) =>
        certificates.find((c) => c.certificate_code === code) || null;
    CertificateModel.findForVerification = async (code) => {
        const found = certificates.find((c) => c.certificate_code === code);
        return found
            ? { ...found, current_status: found.revoked_at ? "REVOKED" : "ACTIVE", total_months: 1 }
            : null;
    };
    CertificateModel.findAllForAdmin = async (args) => {
        listArgs = args;
        return certificates.map((c) => ({ ...c, current_status: c.revoked_at ? "REVOKED" : "ACTIVE" }));
    };
    CertificateModel.revoke = async (code, args) => {
        revokeArgs = { code, ...args };
        const found = certificates.find((c) => c.certificate_code === code);
        if (!found) return { outcome: "not_found" };
        if (found.revoked_at) return { outcome: "already_revoked", certificate: found };
        found.revoked_at = new Date();
        found.revoked_reason = args.reason;
        return { outcome: "revoked", certificate: found, endedSubscriptions: 1 };
    };
    const app = express();
    app.use(express.json());
    app.use("/api/certificates", routes);
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    UserModel.findById = originals.findUser;
    CertificateModel.findByOrderBatchCode = originals.findByOrder;
    CertificateModel.findByCertificateCode = originals.findByCode;
    CertificateModel.findForVerification = originals.findForVerification;
    CertificateModel.findAllForAdmin = originals.findAllForAdmin;
    CertificateModel.revoke = originals.revoke;
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
});

const token = (id) => jwt.sign({ sub: String(id) }, process.env.JWT_SECRET || "local-development-secret");
const call = (method, urlPath, userId) =>
    fetch(`${baseUrl}/api/certificates${urlPath}`, {
        method,
        headers: userId ? { Authorization: `Bearer ${token(userId)}` } : {},
    });
const generate = (code, userId) => call("POST", `/generate/${code}`, userId);
const download = (code, userId) => call("GET", `/download/${code}`, userId);
const storedFiles = () => fs.readdirSync(certUploadDir);

test("requires a token and the BUSINESS or ADMIN role", async () => {
    assert.equal((await generate("ORD-202611-0001")).status, 401);
    assert.equal((await download("CERT-202611-0001")).status, 401);
    assert.equal((await generate("ORD-202611-0001", 1)).status, 403);
    assert.equal((await download("CERT-202611-0001", 1)).status, 403);
    assert.deepEqual(storedFiles(), []);
});

test("rejects malformed codes with 400", async () => {
    assert.equal((await generate("ORD-1", 4)).status, 400);
    assert.equal((await download("CERT-202611-0001.v2.pdf", 4)).status, 400);
    assert.equal((await download("..%2F..%2Fserver.js", 4)).status, 400);
});

test("another business cannot see the certificate and gets the same 404 as a missing one", async () => {
    const foreign = await generate("ORD-202611-0001", 2);
    const missing = await generate("ORD-202611-9999", 2);
    assert.equal(foreign.status, 404);
    assert.equal(missing.status, 404);
    assert.deepEqual(await foreign.json(), await missing.json());
    assert.equal((await download("CERT-202611-0001", 2)).status, 404);
    assert.deepEqual(storedFiles(), []);
});

test("owner generates the PDF and receives a download link", async () => {
    const response = await generate("ORD-202611-0001", 4);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.success, true);
    assert.equal(body.data.certificate_code, "CERT-202611-0001");
    assert.equal(body.data.business_name, "Corner Coffee House - District 1 Branch");
    assert.equal(body.data.download_url, "/api/certificates/download/CERT-202611-0001");
    assert.deepEqual(storedFiles(), ["CERT-202611-0001.v2.pdf"]);
});

test("owner and admin download the PDF as an attachment", async () => {
    for (const userId of [4, 3]) {
        const response = await download("CERT-202611-0001", userId);
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("content-type"), "application/pdf");
        assert.match(response.headers.get("content-disposition"), /attachment; filename="CERT-202611-0001\.pdf"/);
        assert.equal(response.headers.get("cache-control"), "private, no-store");
        const bytes = Buffer.from(await response.arrayBuffer());
        assert.equal(bytes.subarray(0, 5).toString("latin1"), "%PDF-");
    }
});

test("download renders the PDF on first request when it does not exist yet", async () => {
    fs.rmSync(path.join(certUploadDir, "CERT-202611-0001.v2.pdf"));
    const response = await download("CERT-202611-0001", 4);
    assert.equal(response.status, 200);
    assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0, 5).toString("latin1"), "%PDF-");
    assert.ok(storedFiles().includes("CERT-202611-0001.v2.pdf"));
});

test("owner's generate response includes a signed verification link", async () => {
    const body = await (await generate("ORD-202611-0001", 4)).json();
    assert.equal(
        body.data.verify_url,
        `http://localhost:3000/verify/CERT-202611-0001?sig=${signCertificateCode("CERT-202611-0001")}`,
    );
});

test("verify is public and returns only what a third party needs", async () => {
    const response = await call("GET", `/verify/CERT-202611-0001?sig=${signCertificateCode("CERT-202611-0001")}`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const { data } = await response.json();
    assert.equal(data.valid, true);
    assert.equal(data.status, "ACTIVE");
    assert.equal(data.business_name, "Corner Coffee House - District 1 Branch");
    for (const hidden of ["user_id", "order_batch_code", "total_amount", "tax_code", "business_address"]) {
        assert.equal(hidden in data, false, `${hidden} must not be public`);
    }
});

test("verify answers the same 404 for a bad signature, a missing code and a malformed code", async () => {
    const otherSig = signCertificateCode("CERT-202611-0002");
    const responses = await Promise.all([
        call("GET", "/verify/CERT-202611-0001"),
        call("GET", `/verify/CERT-202611-0001?sig=${otherSig}`),
        call("GET", `/verify/CERT-202611-0001?sig=${"A".repeat(22)}`),
        call("GET", `/verify/CERT-202611-0001?sig=a&sig=b`),
        call("GET", `/verify/CERT-202611-0002?sig=${otherSig}`),
        call("GET", `/verify/not-a-code?sig=${otherSig}`),
    ]);
    const bodies = await Promise.all(responses.map((r) => r.json()));
    for (const response of responses) assert.equal(response.status, 404);
    for (const body of bodies) assert.deepEqual(body, bodies[0]);
});

// ---- Revocation (runs last: it mutates the shared fixture) ----

const revoke = (code, userId, body) =>
    fetch(`${baseUrl}/api/certificates/${code}/revoke`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            ...(userId ? { Authorization: `Bearer ${token(userId)}` } : {}),
        },
        body: JSON.stringify(body ?? {}),
    });

test("only ADMIN can list certificates, with validated filters", async () => {
    assert.equal((await call("GET", "/")).status, 401);
    assert.equal((await call("GET", "/", 4)).status, 403);
    assert.equal((await call("GET", "/?status=bogus", 3)).status, 400);

    const response = await call("GET", "/?search=%20Corner%20Coffee%20&status=active", 3);
    assert.equal(response.status, 200);
    assert.deepEqual(listArgs, { search: "Corner Coffee", status: "ACTIVE" });
    assert.equal((await response.json()).data[0].certificate_code, "CERT-202611-0001");
});

test("only ADMIN can revoke, and a reason of 5 to 500 characters is required", async () => {
    assert.equal((await revoke("CERT-202611-0001", null, { reason: "Refunded" })).status, 401);
    assert.equal((await revoke("CERT-202611-0001", 4, { reason: "Refunded" })).status, 403);
    for (const body of [{}, { reason: "  abc  " }, { reason: 12345 }, { reason: "x".repeat(501) }]) {
        assert.equal((await revoke("CERT-202611-0001", 3, body)).status, 400);
    }
    assert.equal((await revoke("CERT-1", 3, { reason: "Refunded" })).status, 400);
    assert.equal((await revoke("CERT-202611-9999", 3, { reason: "Refunded" })).status, 404);
    assert.equal(certificates[0].revoked_at, undefined);
});

test("ADMIN revokes: licence ends, cached PDF is dropped, verify reports REVOKED", async () => {
    assert.equal((await download("CERT-202611-0001", 4)).status, 200);
    assert.ok(storedFiles().includes("CERT-202611-0001.v2.pdf"));

    const response = await revoke("CERT-202611-0001", 3, { reason: "  Payment charged back  " });
    assert.equal(response.status, 200);
    const { data } = await response.json();
    assert.equal(data.status, "REVOKED");
    assert.equal(data.revoked_reason, "Payment charged back");
    assert.equal(data.ended_subscriptions, 1);
    assert.deepEqual(revokeArgs, { code: "CERT-202611-0001", revokedBy: 3, reason: "Payment charged back" });
    assert.equal(storedFiles().includes("CERT-202611-0001.v2.pdf"), false);

    const verified = await call("GET", `/verify/CERT-202611-0001?sig=${signCertificateCode("CERT-202611-0001")}`);
    const body = await verified.json();
    assert.equal(verified.status, 200);
    assert.equal(body.data.status, "REVOKED");
    assert.ok(body.data.revoked_at);
    assert.equal("revoked_reason" in body.data, false, "the reason stays private");

    assert.equal((await revoke("CERT-202611-0001", 3, { reason: "Second attempt" })).status, 409);
    assert.equal((await download("CERT-202611-0001", 4)).status, 200, "owner can still download the stamped PDF");
});
