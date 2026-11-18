const { test } = require("node:test");
const assert = require("node:assert/strict");
const { signCertificateCode, isValidSignature, verificationUrlFor } = require("../src/modules/certificates/certificate-verify");

test("signatures are deterministic, 22 url-safe characters and bound to the code", () => {
    const sig = signCertificateCode("CERT-202611-772615");
    assert.match(sig, /^[A-Za-z0-9_-]{22}$/);
    assert.equal(signCertificateCode("CERT-202611-772615"), sig);
    assert.notEqual(signCertificateCode("CERT-202611-772616"), sig);
});

test("isValidSignature accepts only the exact signature for that code", () => {
    const code = "CERT-202611-772615";
    const sig = signCertificateCode(code);
    assert.equal(isValidSignature(code, sig), true);
    assert.equal(isValidSignature("CERT-202611-772616", sig), false);
    const tampered = (sig[0] === "A" ? "B" : "A") + sig.slice(1);
    assert.equal(isValidSignature(code, tampered), false);
    for (const bad of [undefined, null, "", sig.slice(1), `${sig}x`, [sig], sig.toLowerCase() === sig ? "!".repeat(22) : sig.toLowerCase()]) {
        assert.equal(isValidSignature(code, bad), false);
    }
});

test("verification URL points at the frontend verify page with the signature", () => {
    const url = new URL(verificationUrlFor("CERT-202611-772615"));
    assert.equal(url.pathname, "/verify/CERT-202611-772615");
    assert.equal(url.searchParams.get("sig"), signCertificateCode("CERT-202611-772615"));
});
