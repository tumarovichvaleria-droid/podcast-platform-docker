// controllers/watchlistController.js
const { Watchlist, Episode, Podcast } = require("../models");

exports.getWatchlist = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const items = await Watchlist.findAll({
      where: { userId },
      include: [
        {
          model: Episode,
          required: true,
          include: [
            {
              model: Podcast,
              attributes: ["id", "title", "author", "coverUrl"],
              required: false,
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"], ["id", "DESC"]],
    });

    const formatted = items.map((item) => {
      const plain = item.toJSON();
      const ep = plain.Episode || {};
      return {
        id: plain.id,
        watchlistId: plain.id,
        episodeId: plain.episodeId,
        savedAt: plain.createdAt,
        ...ep,
        id: ep.id ?? plain.episodeId,
        podcastName: ep.podcastName || ep.Podcast?.title || "",
      };
    });

    res.json(formatted);
  } catch (err) {
    next(err);
  }
};

exports.toggleWatchlist = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const episodeId = Number(req.params.episodeId ?? req.body.episodeId);

    if (!Number.isInteger(episodeId) || episodeId <= 0) {
      return res.status(400).json({ error: "Некорректный ID выпуска" });
    }

    const episode = await Episode.findByPk(episodeId);
    if (!episode) {
      return res.status(404).json({ error: "Выпуск не найден" });
    }

    const existing = await Watchlist.findOne({
      where: { userId, episodeId },
    });

    if (existing) {
      await existing.destroy();
      return res.json({
        episodeId,
        saved: false,
      });
    }

    const created = await Watchlist.create({ userId, episodeId });
    res.status(201).json({
      id: created.id,
      episodeId,
      saved: true,
    });
  } catch (err) {
    next(err);
  }
};