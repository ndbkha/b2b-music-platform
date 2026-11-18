const express = require("express");
const certificatesController = require("./certificates.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();
const ownerOrAdmin = [verifyAccessToken, requireRoles("BUSINESS", "ADMIN")];
const adminOnly = [verifyAccessToken, requireRoles("ADMIN")];

router.get("/", adminOnly, certificatesController.list);
router.patch("/:certificateCode/revoke", adminOnly, certificatesController.revoke);

router.post("/generate/:orderBatchCode", ownerOrAdmin, certificatesController.generate);
router.get("/download/:certificateCode", ownerOrAdmin, certificatesController.download);
// Public: opened by third parties scanning the QR code; protected by the HMAC `sig`.
router.get("/verify/:certificateCode", certificatesController.verify);

module.exports = router;
