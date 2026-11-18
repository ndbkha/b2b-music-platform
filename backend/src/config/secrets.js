// Central place to read secrets so every module uses the same value.
// In production a missing secret is a boot-time crash, never a silent fallback.
// Local development (NODE_ENV unset) keeps a fixed dev-only value so the
// stack and test suite run without configuration.

const isProduction = process.env.NODE_ENV === "production";

const requireSecret = (name, devDefault) => {
    const value = process.env[name];
    if (value) return value;
    if (isProduction) {
        throw new Error(`${name} must be set in production; refusing to start with a hardcoded secret`);
    }
    return devDefault;
};

module.exports = {
    jwtSecret: requireSecret("JWT_SECRET", "local-development-secret"),
    certVerifySecret: requireSecret("CERT_VERIFY_SECRET", "local-development-cert-verify-secret"),
};
