const { Episode, Podcast } = require('../models');

let ioInstance = null;
exports.setSocketIO = (io) => {
  ioInstance = io;
};

const MAX_STR_LEN = 50;

const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

exports.getAllEpisodes = async (req, res, next) => {
  try {
    const episodes = await Episode.findAll({ include: Podcast });
    res.json(episodes);
  } catch (err) {
    next(err);
  }
};

exports.getEpisodeById = async (req, res, next) => {
  try {
    const episode = await Episode.findByPk(req.params.id, { include: Podcast });
    if (!episode) {
      return res.status(404).json({ error: "Эпизод не найден" });
    }
    res.json(episode);
  } catch (err) {
    next(err);
  }
};

const validateEpisodeData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.title !== undefined) {
    if (!isNonEmptyString(data.title)) {
      errors.push("Поле title обязательно и не может быть пустым или состоять только из пробелов");
    } else if (data.title.trim().length > MAX_STR_LEN) {
      errors.push(`Поле title не должно превышать ${MAX_STR_LEN} символов`);
    }
  }

  if (!isUpdate || data.podcastName !== undefined) {
    if (!isNonEmptyString(data.podcastName)) {
      errors.push("Поле podcastName обязательно и не может быть пустым или состоять только из пробелов");
    } else if (data.podcastName.trim().length > MAX_STR_LEN) {
      errors.push(`Поле podcastName не должно превышать ${MAX_STR_LEN} символов`);
    }
  }

  if (!isUpdate || data.durationMinutes !== undefined) {
    if (
      typeof data.durationMinutes !== 'number' ||
      !Number.isFinite(data.durationMinutes) ||
      data.durationMinutes <= 0
    ) {
      errors.push("Поле durationMinutes обязательно и должно быть числом больше 0");
    }
  }

  if (!isUpdate || data.audioUrl !== undefined) {
    if (!isNonEmptyString(data.audioUrl)) {
      errors.push("Поле audioUrl обязательно и не может быть пустым");
    } else if (data.audioUrl.trim().length > MAX_STR_LEN) {
      errors.push(`Поле audioUrl не должно превышать ${MAX_STR_LEN} символов`);
    }
  }

  if (data.playsCount !== undefined) {
    if (
      typeof data.playsCount !== 'number' ||
      !Number.isInteger(data.playsCount) ||
      data.playsCount < 0
    ) {
      errors.push("Поле playsCount должно быть целым неотрицательным числом (>= 0)");
    }
  }

  if (data.description !== undefined) {
    if (!isNonEmptyString(data.description)) {
      errors.push("Поле description не может быть пустой строкой или состоять только из пробелов");
    } else if (data.description.trim().length > MAX_STR_LEN) {
      errors.push(`Поле description не должно превышать ${MAX_STR_LEN} символов`);
    }
  }

  if (data.isExplicit !== undefined && typeof data.isExplicit !== 'boolean') {
    errors.push("Поле isExplicit должно иметь логический тип (true/false)");
  }

  return errors;
};

exports.createEpisode = async (req, res, next) => {
  try {
    const errors = validateEpisodeData(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const { title, podcastName, durationMinutes, audioUrl, playsCount, description, isExplicit } = req.body;
    const cleanPodcastName = podcastName.trim().slice(0, MAX_STR_LEN);

    const [podcast] = await Podcast.findOrCreate({
      where: { title: cleanPodcastName },
      defaults: {
        description: "Автоматически создан при добавлении эпизода",
        author: "Неизвестен"
      }
    });

    const episode = await Episode.create({
      title: title.trim(),
      podcastName: podcast.title,
      durationMinutes: Number(durationMinutes),
      audioUrl: audioUrl.trim(),
      playsCount: playsCount !== undefined ? Number(playsCount) : 0,
      description: description ? description.trim() : "Описание отсутствует.",
      isExplicit: isExplicit !== undefined ? Boolean(isExplicit) : false,
      podcastId: podcast.id
    });

    if (ioInstance) {
      ioInstance.emit('newEpisodeNotification', {
        id: episode.id,
        podcastId: podcast.id,
        title: episode.title,
        podcastName: podcast.title,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }

    return res.status(201).json(episode);
  } catch (err) {
    next(err);
  }
};

exports.updateEpisode = async (req, res, next) => {
  try {
    const episode = await Episode.findByPk(req.params.id);
    if (!episode) {
      return res.status(404).json({
        error: "Конфликт редактирования: пока вы редактировали, другой администратор удалил этот выпуск.",
        code: "ENTITY_DELETED",
      });
    }

    // Вариант 1 конфликта: запись изменена другим администратором (409 Conflict)
    const { clientUpdatedAt, forceOverwrite } = req.body;
    if (clientUpdatedAt && !forceOverwrite) {
      const dbTime = new Date(episode.updatedAt).getTime();
      const clientTime = new Date(clientUpdatedAt).getTime();

      if (Number.isFinite(clientTime) && dbTime !== clientTime) {
        return res.status(409).json({
          error: "Конфликт редактирования: другой администратор уже обновил этот выпуск.",
          code: "EDIT_CONFLICT",
          currentData: episode,
        });
      }
    }

    const errors = validateEpisodeData(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const payload = {
      title: req.body.title.trim(),
      podcastName: req.body.podcastName.trim(),
      durationMinutes: Number(req.body.durationMinutes),
      audioUrl: req.body.audioUrl.trim(),
      ...(req.body.playsCount !== undefined && { playsCount: Number(req.body.playsCount) }),
      ...(req.body.description !== undefined && { description: req.body.description.trim() }),
      ...(req.body.isExplicit !== undefined && { isExplicit: Boolean(req.body.isExplicit) }),
    };

    await episode.update(payload);
    res.json(episode);
  } catch (err) {
    next(err);
  }
};

exports.patchEpisode = async (req, res, next) => {
  try {
    const episode = await Episode.findByPk(req.params.id);
    if (!episode) {
      return res.status(404).json({
        error: "Конфликт редактирования: пока вы редактировали, другой администратор удалил этот выпуск.",
        code: "ENTITY_DELETED",
      });
    }

    // Вариант 1 конфликта: запись изменена другим администратором (409 Conflict)
    const { clientUpdatedAt, forceOverwrite } = req.body;
    if (clientUpdatedAt && !forceOverwrite) {
      const dbTime = new Date(episode.updatedAt).getTime();
      const clientTime = new Date(clientUpdatedAt).getTime();

      if (Number.isFinite(clientTime) && dbTime !== clientTime) {
        return res.status(409).json({
          error: "Конфликт редактирования: другой администратор уже обновил этот выпуск.",
          code: "EDIT_CONFLICT",
          currentData: episode,
        });
      }
    }

    const errors = validateEpisodeData(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const payload = { ...req.body };
    delete payload.clientUpdatedAt;
    delete payload.forceOverwrite;

    if (payload.title !== undefined) payload.title = payload.title.trim();
    if (payload.podcastName !== undefined) payload.podcastName = payload.podcastName.trim();
    if (payload.audioUrl !== undefined) payload.audioUrl = payload.audioUrl.trim();
    if (payload.description !== undefined) payload.description = payload.description.trim();

    await episode.update(payload);
    res.json(episode);
  } catch (err) {
    next(err);
  }
};

exports.deleteEpisode = async (req, res, next) => {
  try {
    const episode = await Episode.findByPk(req.params.id);
    if (!episode) {
      return res.status(404).json({ error: "Эпизод не найден" });
    }

    await episode.destroy();
    res.json({ message: "Эпизод успешно удален" });
  } catch (err) {
    next(err);
  }
};

exports.incrementListen = async (req, res, next) => {
  try {
    const episode = await Episode.findByPk(req.params.id);
    if (!episode) return res.status(404).json({ error: "Эпизод не найден" });

    episode.playsCount = (episode.playsCount || 0) + 1;
    await episode.save();

    res.json({
      message: "Воспроизведение начато",
      playsCount: episode.playsCount
    });
  } catch (err) {
    next(err);
  }
};