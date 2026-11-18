const crypto = require("node:crypto");

// Signs public verification links so certificate codes (short and partly
// sequential) cannot be enumerated to harvest customer names.
const SECRET = process.env.CERT_VERIFY_SECRET || "local-development-cert-verify-secret";

// Frontend origin printed into the QR code; defaults to the CORS origin, which
// is the frontend in every existing setup.
const PUBLIC_APP_URL = (process.env.PUBLIC_APP_URL || process.env.CORS_ORIGIN || "http://localhost:3000").replace(
    /\/+$/,
    "",
);

// 16 bytes of HMAC-SHA256 (128 bits), base64url: 22 characters.
const SIGNATURE_BYTES = 16;
const SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{22}$/;

const signCertificateCode = (certificateCode) =>
    crypto
        .createHmac("sha256", SECRET)
        .update(`certificate-verify:${certificateCode}`)
        .digest()
        .subarray(0, SIGNATURE_BYTES)
        .toString("base64url");

const isValidSignature = (certificateCode, signature) => {
    if (typeof certificateCode !== "string" || typeof signature !== "string" || !SIGNATURE_PATTERN.test(signature)) {
        return false;
    }
    const expected = Buffer.from(signCertificateCode(certificateCode), "utf8");
    const actual = Buffer.from(signature, "utf8");
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

const verificationUrlFor = (certificateCode) =>
    `${PUBLIC_APP_URL}/verify/${encodeURIComponent(certificateCode)}?sig=${signCertificateCode(certificateCode)}`;

module.exports = {
    signCertificateCode,
    isValidSignature,
    verificationUrlFor,
};
