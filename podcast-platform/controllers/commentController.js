const jwt = require('jsonwebtoken');
const { Comment, CommentLike, Podcast, User } = require('../models');

const isAdminUser = (user) => {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.role === 'ADMIN' ||
    user.isAdmin === true ||
    (typeof user.email === 'string' && user.email.toLowerCase().includes('admin'))
  );
};

const extractOptionalUserId = (req) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return null;
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'super_secret_key_podcast_platform_2026'
    );
    return decoded?.id ?? null;
  } catch {
    return null;
  }
};

const formatCommentWithLikes = (commentInstance, currentUserId) => {
  const plain = commentInstance.toJSON ? commentInstance.toJSON() : { ...commentInstance };
  const likesList = Array.isArray(plain.likes) ? plain.likes : [];
  const likesCount = likesList.length;
  const likedByMe = currentUserId
    ? likesList.some((like) => Number(like.userId) === Number(currentUserId))
    : false;

  const { likes, ...rest } = plain;
  return {
    ...rest,
    likesCount,
    likedByMe,
  };
};

exports.getAllComments = async (req, res, next) => {
  try {
    const comments = await Comment.findAll({
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'role'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(comments);
  } catch (err) {
    next(err);
  }
};

exports.getCommentsByPodcast = async (req, res, next) => {
  try {
    const podcastId = Number(req.params.podcastId);
    if (!Number.isInteger(podcastId) || podcastId <= 0) {
      return res.status(400).json({ error: 'Некорректный ID подкаста' });
    }

    const sortBy = req.query.sort === 'popular' ? 'popular' : 'newest';
    const currentUserId = extractOptionalUserId(req);

    const comments = await Comment.findAll({
      where: { podcastId },
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'role'],
          required: false,
        },
        ...(CommentLike
          ? [
              {
                model: CommentLike,
                as: 'likes',
                attributes: ['id', 'userId'],
                required: false,
              },
            ]
          : []),
      ],
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });

    const formatted = comments.map((c) => formatCommentWithLikes(c, currentUserId));

    if (sortBy === 'popular') {
      formatted.sort((a, b) => {
        if (b.likesCount !== a.likesCount) {
          return b.likesCount - a.likesCount;
        }
        const timeDiff =
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (timeDiff !== 0) return timeDiff;
        return Number(b.id) - Number(a.id);
      });
    }

    res.json(formatted);
  } catch (err) {
    next(err);
  }
};

exports.createComment = async (req, res, next) => {
  try {
    const podcastId = Number(req.body.podcastId ?? req.params.podcastId);
    const rawText = typeof req.body.text === 'string' ? req.body.text.trim() : '';

    if (!Number.isInteger(podcastId) || podcastId <= 0) {
      return res.status(400).json({ error: 'Укажите корректный ID подкаста' });
    }
    if (!rawText) {
      return res.status(400).json({ error: 'Текст комментария не может быть пустым' });
    }
    if (rawText.length > 1000) {
      return res.status(400).json({ error: 'Комментарий не должен превышать 1000 символов' });
    }

    const podcast = await Podcast.findByPk(podcastId);
    if (!podcast) {
      return res.status(404).json({ error: 'Подкаст не найден' });
    }

    const created = await Comment.create({
      podcastId,
      userId: req.user.id,
      text: rawText,
    });

    const fullComment = await Comment.findByPk(created.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'role'],
          required: false,
        },
        ...(CommentLike
          ? [
              {
                model: CommentLike,
                as: 'likes',
                attributes: ['id', 'userId'],
                required: false,
              },
            ]
          : []),
      ],
    });

    res.status(201).json(formatCommentWithLikes(fullComment, req.user.id));
  } catch (err) {
    next(err);
  }
};

exports.updateComment = async (req, res, next) => {
  try {
    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      return res.status(400).json({ error: 'Некорректный ID комментария' });
    }

    const comment = await Comment.findByPk(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    const canEdit =
      isAdminUser(req.user) || Number(comment.userId) === Number(req.user.id);
    if (!canEdit) {
      return res
        .status(403)
        .json({ error: 'Редактировать можно только свой комментарий' });
    }

    const rawText = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      return res.status(400).json({ error: 'Текст комментария не может быть пустым' });
    }
    if (rawText.length > 1000) {
      return res.status(400).json({ error: 'Комментарий не должен превышать 1000 символов' });
    }

    await comment.update({ text: rawText });

    const updated = await Comment.findByPk(comment.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'role'],
          required: false,
        },
        ...(CommentLike
          ? [
              {
                model: CommentLike,
                as: 'likes',
                attributes: ['id', 'userId'],
                required: false,
              },
            ]
          : []),
      ],
    });

    res.json(formatCommentWithLikes(updated, req.user.id));
  } catch (err) {
    next(err);
  }
};

exports.deleteComment = async (req, res, next) => {
  try {
    if (!isAdminUser(req.user)) {
      return res
        .status(403)
        .json({ error: 'Удалять комментарии может только администратор' });
    }

    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      return res.status(400).json({ error: 'Некорректный ID комментария' });
    }

    const comment = await Comment.findByPk(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    await comment.destroy();
    res.json({ message: 'Комментарий удалён', id: commentId });
  } catch (err) {
    next(err);
  }
};

exports.toggleCommentLike = async (req, res, next) => {
  try {
    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      return res.status(400).json({ error: 'Некорректный ID комментария' });
    }

    const userId = req.user.id;
    const comment = await Comment.findByPk(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    const existingLike = await CommentLike.findOne({
      where: { commentId, userId },
    });

    let liked = false;
    if (existingLike) {
      await existingLike.destroy();
      liked = false;
    } else {
      await CommentLike.create({ commentId, userId });
      liked = true;
    }

    const likesCount = await CommentLike.count({ where: { commentId } });

    res.json({
      commentId,
      liked,
      likesCount,
    });
  } catch (err) {
    next(err);
  }
};