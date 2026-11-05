const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");

const port = Number(process.env.PORT || 8080);
const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://admin:password123@localhost:5432/music_b2b",
});

const app = express();
const upload = multer({ dest: uploadDirectory });

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:3000" }));
app.use(express.json());
app.use("/uploads", express.static(uploadDirectory));

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Database health check failed:", error);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.get("/api/tracks", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, title, artist, file_path, created_at FROM tracks ORDER BY created_at DESC",
    );
    res.json(rows);
  } catch (error) {
    console.error("Unable to load tracks:", error);
    res.status(500).json({ error: "Unable to load tracks" });
  }
});

app.post("/api/tracks", upload.single("audio"), async (req, res) => {
  if (!req.file || !req.body.title || !req.body.artist) {
    return res
      .status(400)
      .json({ error: "title, artist and an audio file are required" });
  }

  try {
    const { rows } = await pool.query(
      "INSERT INTO tracks (title, artist, file_path) VALUES ($1, $2, $3) RETURNING *",
      [req.body.title, req.body.artist, req.file.path],
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Unable to create track:", error);
    res.status(500).json({ error: "Unable to create track" });
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Backend listening on http://localhost:${port}`);
});

