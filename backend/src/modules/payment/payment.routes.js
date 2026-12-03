const express = require("express");
const paymentController = require("./payment.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();
const businessOnly = [verifyAccessToken, requireRoles("BUSINESS")];

router.post("/mock-checkout", businessOnly, paymentController.mockCheckout);
router.get("/history", businessOnly, paymentController.getPaymentHistory);

module.exports = router;
