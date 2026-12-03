const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yamljs");

const db = require("./config/db");
require("./config/private-media").assertStorageConfigured();
const { ensureCertificateSchema, ensureLicensingSchema, ensureRightsSchema } = require('./config/migrate');

const authRoutes = require("./modules/auth/auth.routes");
const tracksRoutes = require("./modules/tracks/tracks.routes");
const playlistsRoutes = require("./modules/playlists/playlists.routes");
const audioRoutes = require("./modules/audio/audio.routes");
const paymentRoutes = require("./modules/payment/payment.routes");
const certificatesRoutes = require("./modules/certificates/certificates.routes");
const adminRoutes = require("./modules/admin/admin.routes");
const cartRoutes = require("./modules/cart/cart.routes");
const subscriptionRoutes = require("./modules/subscription/subscription.routes");

const port = Number(process.env.PORT || 8080);
const app = express();

app.use(
    cors({
        origin: process.env.CORS_ORIGIN || "http://localhost:3000",
        credentials: true,
    }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const openapiPath = path.join(__dirname, "docs", "openapi.yaml");
if (fs.existsSync(openapiPath)) {
    const swaggerDocument = YAML.load(openapiPath);
    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

app.get("/health", async (_req, res) => {
    try {
        await db.query("SELECT 1");
        res.json({ status: "ok", database: "connected" });
    } catch (error) {
        console.error("Database health check failed:", error);
        res.status(503).json({ status: "error", database: "unavailable" });
    }
});

app.use("/api/v1", require("./modules/licensing/routes"));
app.use("/api/auth", authRoutes);
app.use("/api", tracksRoutes);
app.use("/api/playlists", playlistsRoutes);
app.use("/api", audioRoutes);
app.use("/api/certificates", certificatesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/subscriptions", subscriptionRoutes);

async function start() {
    const migrated = await ensureCertificateSchema(db, { apply: process.env.NODE_ENV !== 'production' });
    await ensureLicensingSchema(db, { apply: process.env.NODE_ENV !== 'production' });
    await ensureRightsSchema(db, { apply: process.env.NODE_ENV !== 'production' });
    if (migrated) console.log('Certificate revocation schema updated; existing data preserved.');
    app.listen(port, "0.0.0.0", () => {
        console.log(`Backend listening on http://localhost:${port}`);
        console.log(`Swagger API Docs available at http://localhost:${port}/api-docs`);
    });
}

start().catch(async error => {
    console.error('[Backend startup failed]', error.message);
    await db.pool.end();
    process.exitCode = 1;
});
