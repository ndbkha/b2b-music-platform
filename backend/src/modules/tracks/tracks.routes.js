const express = require("express");
const TrackController = require("./tracks.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();

const adminOnly = [verifyAccessToken, requireRoles("ADMIN")];
const artistOnly = [verifyAccessToken, requireRoles("ARTIST")];
// Only listening (licensed) businesses may record plays, not artists.
const businessOnly = [verifyAccessToken, requireRoles("BUSINESS")];

router.post('/track-play', businessOnly, TrackController.recordPlay);
router.get('/artist/dashboard', artistOnly, TrackController.getArtistDashboard);

router.get('/pricing-tiers', TrackController.findAllActivePricingTiers);
router.get('/tracks', TrackController.findAllApproved);
router.get('/tracks/:trackId', TrackController.findById);

router.get('/artist/tracks', artistOnly, TrackController.findByArtistId);
router.put('/artist/tracks/:trackId', artistOnly, TrackController.updateMetadataByArtist);
router.patch('/artist/tracks/:trackId/pricing', artistOnly, TrackController.updatePricingByArtist);

router.patch('/admin/pricing-tiers/:tierId', adminOnly, TrackController.updatePricingTierByAdmin);
router.get('/admin/tracks/', adminOnly, TrackController.findAllForAdmin);
router.patch('/admin/tracks/:trackId/status', adminOnly, TrackController.reviewTrackByAdmin);

module.exports = router;