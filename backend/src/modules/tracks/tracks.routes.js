const express = require("express");
const TrackController = require("./tracks.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();

const adminOnly = [verifyAccessToken, requireRoles("ADMIN")];
const artistOnly = [verifyAccessToken, requireRoles("ARTIST")];

router.get('/pricing-tiers', TrackController.findAllActivePricingTiers);
router.get('/tracks', TrackController.findAllApproved);
router.get('/tracks/:trackId', TrackController.findById);

router.post('/create', artistOnly, TrackController.create);
router.get('/artist/tracks', artistOnly, TrackController.findByArtistId);
router.put('/api/artist/tracks/:trackId', artistOnly, TrackController.updateMetadataByArtist);
router.patch('/api/artist/tracks/:trackId/pricing', artistOnly, TrackController.updatePricingByArtist);

router.patch('/admin/pricing-tiers/:tierId', adminOnly, TrackController.updatePricingTierByAdmin);
router.get('/admin/tracks/', adminOnly, TrackController.findAllForAdmin);
router.patch('/api/admin/tracks/:trackId/status', adminOnly, TrackController.reviewTrackByAdmin);

module.exports = router;