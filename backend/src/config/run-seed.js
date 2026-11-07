const fs = require("node:fs");
const path = require("node:path");
const db = require("./db");

async function runSeed() {
    try {
        console.log("⏳ Đang tiến hành chạy Seed Data thủ công...");
        const seedSqlPath = path.join(__dirname, "seed.sql");
        const sql = fs.readFileSync(seedSqlPath, "utf8");
        await db.query(sql);
        console.log("✅ Đã bơm Seed Data thành công vào PostgreSQL!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Lỗi khi chạy Seed Data:", error);
        process.exit(1);
    }
}

runSeed();
