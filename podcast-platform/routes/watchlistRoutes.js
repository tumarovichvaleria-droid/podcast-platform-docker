const express = require("express");
const router = express.Router();
const watchlistController = require("../controllers/watchlistController");
const { authenticateToken } = require("../middleware/auth");

router.get("/", authenticateToken, watchlistController.getWatchlist);
router.post(
  "/toggle/:episodeId",
  authenticateToken,
  watchlistController.toggleWatchlist
);

module.exports = router;