const express = require("express");
const cartController = require("./cart.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();
const businessOnly = [verifyAccessToken, requireRoles("BUSINESS")];

router.get("/", businessOnly, cartController.getCart);
router.post("/", businessOnly, cartController.addToCart);
router.delete("/", businessOnly, cartController.deleteCart);
router.patch("/:trackId", businessOnly, cartController.updateTrackMonth);
router.delete("/:trackId", businessOnly, cartController.removeTrackFromCart);

module.exports = router;