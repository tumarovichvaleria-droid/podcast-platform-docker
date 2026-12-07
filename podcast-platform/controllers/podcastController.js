const { Podcast, Episode, Subscription, sequelize } = require('../models');

const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

exports.getAllPodcasts = async (req, res, next) => {
  try {
    const podcasts = await Podcast.findAll({
      include: [Episode]
    });
    res.json(podcasts);
  } catch (err) {
    next(err);
  }
};

exports.getPodcastById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Некорректный ID подкаста" });
    }

    const podcast = await Podcast.findByPk(id, {
      include: [Episode]
    });
    if (!podcast) {
      return res.status(404).json({ error: "Подкаст не найден" });
    }
    res.json(podcast);
  } catch (err) {
    next(err);
  }
};

const validatePodcastData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.title !== undefined) {
    if (!isNonEmptyString(data.title)) {
      errors.push("Поле title обязательно и не может быть пустым или состоять из пробелов");
    } else if (data.title.trim().length > 50) {
      errors.push("Поле title не должно превышать 50 символов");
    }
  }

  if (data.author !== undefined) {
    if (!isNonEmptyString(data.author)) {
      errors.push("Поле author не может быть пустой строкой");
    } else if (data.author.trim().length > 50) {
      errors.push("Поле author не должно превышать 50 символов");
    }
  }

  if (data.description !== undefined) {
    if (!isNonEmptyString(data.description)) {
      errors.push("Поле description не может быть пустой строкой");
    } else if (data.description.trim().length > 150) {
      errors.push("Поле description не должно превышать 150 символов");
    }
  }

  if (data.coverUrl !== undefined && data.coverUrl !== null) {
    if (!isNonEmptyString(data.coverUrl)) {
      errors.push("Поле coverUrl не может быть пустой строкой");
    } else if (data.coverUrl.trim().length > 100) {
      errors.push("Поле coverUrl не должно превышать 100 символов");
    }
  }

  return errors;
};

exports.createPodcast = async (req, res, next) => {
  try {
    const errors = validatePodcastData(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const podcast = await Podcast.create({
      title: req.body.title.trim(),
      author: req.body.author ? req.body.author.trim() : "Неизвестен",
      description: req.body.description ? req.body.description.trim() : "Описание отсутствует.",
      coverUrl: req.body.coverUrl ? req.body.coverUrl.trim() : "https://via.placeholder.com/150"
    });
    res.status(201).json(podcast);
  } catch (err) {
    next(err);
  }
};

exports.updatePodcast = async (req, res, next) => {
  try {
    const podcast = await Podcast.findByPk(req.params.id);
    if (!podcast) {
      return res.status(404).json({
        error: "Конфликт редактирования: пока вы редактировали, другой администратор удалил этот подкаст.",
        code: "ENTITY_DELETED",
      });
    }

    
    const { clientUpdatedAt, forceOverwrite } = req.body;
    if (clientUpdatedAt && !forceOverwrite) {
      const dbTime = new Date(podcast.updatedAt).getTime();
      const clientTime = new Date(clientUpdatedAt).getTime();

      if (Number.isFinite(clientTime) && dbTime !== clientTime) {
        return res.status(409).json({
          error: "Конфликт редактирования: другой администратор уже обновил этот подкаст.",
          code: "EDIT_CONFLICT",
          currentData: podcast,
        });
      }
    }

    const errors = validatePodcastData(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const previousTitle = podcast.title;
    const nextTitle = req.body.title.trim();

    await sequelize.transaction(async (t) => {
      await podcast.update(
        {
          title: nextTitle,
          ...(req.body.author !== undefined && { author: req.body.author.trim() }),
          ...(req.body.description !== undefined && { description: req.body.description.trim() }),
          ...(req.body.coverUrl !== undefined && { coverUrl: req.body.coverUrl.trim() })
        },
        { transaction: t }
      );

      if (nextTitle !== previousTitle && Episode) {
        await Episode.update(
          { podcastName: nextTitle },
          { where: { podcastId: podcast.id }, transaction: t }
        );
      }
    });

    res.json(podcast);
  } catch (err) {
    next(err);
  }
};

exports.patchPodcast = async (req, res, next) => {
  try {
    const podcast = await Podcast.findByPk(req.params.id);
    if (!podcast) {
      return res.status(404).json({
        error: "Конфликт редактирования: пока вы редактировали, другой администратор удалил этот подкаст.",
        code: "ENTITY_DELETED",
      });
    }

    
    const { clientUpdatedAt, forceOverwrite } = req.body;
    if (clientUpdatedAt && !forceOverwrite) {
      const dbTime = new Date(podcast.updatedAt).getTime();
      const clientTime = new Date(clientUpdatedAt).getTime();

      if (Number.isFinite(clientTime) && dbTime !== clientTime) {
        return res.status(409).json({
          error: "Конфликт редактирования: другой администратор уже обновил этот подкаст.",
          code: "EDIT_CONFLICT",
          currentData: podcast,
        });
      }
    }

    const errors = validatePodcastData(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const payload = { ...req.body };
    delete payload.clientUpdatedAt;
    delete payload.forceOverwrite;

    if (payload.title !== undefined) payload.title = payload.title.trim();
    if (payload.author !== undefined) payload.author = payload.author.trim();
    if (payload.description !== undefined) payload.description = payload.description.trim();
    if (payload.coverUrl !== undefined && payload.coverUrl !== null) {
      payload.coverUrl = payload.coverUrl.trim();
    }

    await sequelize.transaction(async (t) => {
      await podcast.update(payload, { transaction: t });

      if (payload.title && Episode) {
        await Episode.update(
          { podcastName: payload.title },
          { where: { podcastId: podcast.id }, transaction: t }
        );
      }
    });

    res.json(podcast);
  } catch (err) {
    next(err);
  }
};

exports.deletePodcast = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Некорректный ID подкаста" });
    }

    const podcast = await Podcast.findByPk(id);
    if (!podcast) return res.status(404).json({ error: "Подкаст не найден" });

    await sequelize.transaction(async (t) => {
      if (Subscription) {
        await Subscription.destroy({ where: { podcastId: id }, transaction: t });
      }
      if (Episode) {
        await Episode.destroy({ where: { podcastId: id }, transaction: t });
      }
      await podcast.destroy({ transaction: t });
    });

    res.json({ message: "Подкаст успешно удален", podcast: { id } });
  } catch (err) {
    next(err);
  }
};