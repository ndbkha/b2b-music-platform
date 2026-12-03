const express = require("express");
const subscriptionController = require("./subscription.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();
const businessOnly = [verifyAccessToken, requireRoles("BUSINESS")];

router.get("/my-licenses", businessOnly, subscriptionController.getMyLicenses);

module.exports = router;
