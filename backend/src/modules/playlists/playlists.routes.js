const express = require("express");
const PlaylistController = require("./playlists.controller");
const { verifyAccessToken, requireRoles } = require("../../middlewares/auth.middleware");

const router = express.Router();

const businessOnly = [verifyAccessToken, requireRoles("BUSINESS")];

router.get('/', businessOnly, PlaylistController.findByUserId);
router.post('/', businessOnly, PlaylistController.create);
router.get('/:playlistId', businessOnly, PlaylistController.findByIdWithTracks);
router.delete('/:playlistId', businessOnly, PlaylistController.deleteById);
router.post('/:playlistId/tracks', businessOnly, PlaylistController.addTrack);
router.delete('/:playlistId/tracks/:trackId', businessOnly, PlaylistController.removeTrack);

module.exports = router;
