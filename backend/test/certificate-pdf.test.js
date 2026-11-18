const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "certificate-pdf-test-"));
process.env.UPLOAD_DIR = root;
const { certUploadDir } = require("../src/config/upload");
const {
    isValidCertificateCode,
    isValidOrderBatchCode,
    certificateFilePath,
    ensureCertificatePdf,
    removeCertificatePdf,
} = require("../src/modules/certificates/certificate-pdf");

after(() => fs.rmSync(root, { recursive: true, force: true }));

const certificate = (overrides = {}) => ({
    certificate_code: "CERT-202611-F09E26",
    order_batch_code: "ORD-202611-F09E26",
    user_id: 4,
    business_name: "Corner Coffee House - District 1 Branch",
    tax_code: "0312345678",
    business_address: "125 Dong Khoi Street, District 1, Ho Chi Minh City",
    track_title: "Rain on the Old Town (Lofi Mix)",
    artist_name: "Sample Artist",
    package_name: "License Package 03 Months - Track: Rain on the Old Town (Lofi Mix)",
    total_amount: "300000.00",
    valid_from: new Date("2026-11-13T03:00:00Z"),
    valid_until: new Date("2027-02-13T03:00:00Z"),
    issued_at: new Date("2026-11-13T03:00:00Z"),
    ...overrides,
});

test("certificate and order codes accept generated and seeded shapes only", () => {
    for (const code of ["CERT-202611-F09E26", "CERT-202610-0001"]) assert.equal(isValidCertificateCode(code), true);
    for (const code of ["ORD-202611-F09E26", "ORD-202611-0099"]) assert.equal(isValidOrderBatchCode(code), true);
    for (const code of ["../CERT-202611-0001", "CERT-202611-0001.v2.pdf", "cert-202611-0001", "CERT-2026-0001", "", null]) {
        assert.equal(isValidCertificateCode(code), false);
        assert.equal(certificateFilePath(code), null);
    }
    assert.equal(isValidOrderBatchCode("ORD-202611-0001/../x"), false);
    assert.equal(certificateFilePath("CERT-202611-0001"), path.join(certUploadDir, "CERT-202611-0001.v2.pdf"));
});

test("renders a complete PDF with the Vietnamese font embedded", async () => {
    const filePath = await ensureCertificatePdf(certificate());
    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.subarray(0, 5).toString("latin1"), "%PDF-");
    assert.match(bytes.subarray(-8).toString("latin1"), /%%EOF\s*$/);
    assert.match(bytes.toString("latin1"), /BeVietnamPro-Bold/);
    assert.match(bytes.toString("latin1"), /BeVietnamPro-Regular/);
    // The verification QR code is embedded as an image.
    assert.match(bytes.toString("latin1"), /\/Subtype \/Image/);
});

test("reuses an existing file unless forced, and concurrent renders leave no temp files", async () => {
    const cert = certificate({ certificate_code: "CERT-202611-0002" });
    const filePath = await ensureCertificatePdf(cert);
    const firstWrite = fs.statSync(filePath).mtimeMs;

    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(await ensureCertificatePdf(cert), filePath);
    assert.equal(fs.statSync(filePath).mtimeMs, firstWrite);

    const results = await Promise.all([1, 2, 3].map(() => ensureCertificatePdf(cert, { force: true })));
    assert.deepEqual(results, [filePath, filePath, filePath]);
    assert.ok(fs.statSync(filePath).mtimeMs > firstWrite);
    assert.deepEqual(fs.readdirSync(certUploadDir).filter((name) => name.endsWith(".tmp")), []);
});

test("missing optional fields still render", async () => {
    const filePath = await ensureCertificatePdf(
        certificate({ certificate_code: "CERT-202611-0003", tax_code: null, business_address: null, track_title: null }),
    );
    assert.ok(fs.statSync(filePath).size > 1000);
});

test("a revoked certificate still renders (with the stamp) and removal drops the cached file", async () => {
    const cert = certificate({ certificate_code: "CERT-202611-0004", revoked_at: new Date("2026-11-20T03:00:00Z") });
    const filePath = await ensureCertificatePdf(cert);
    assert.ok(fs.statSync(filePath).size > 1000);
    await removeCertificatePdf("CERT-202611-0004");
    assert.equal(fs.existsSync(filePath), false);
    await removeCertificatePdf("CERT-202611-0004");
    await removeCertificatePdf("../evil");
});

test("rejects an invalid certificate code before touching the disk", async () => {
    await assert.rejects(ensureCertificatePdf(certificate({ certificate_code: "../../evil" })));
});
