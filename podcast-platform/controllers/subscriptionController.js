const { Subscription, Podcast, User } = require('../models');

const isAdminUser = (user) => {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.role === 'ADMIN' ||
    user.isAdmin === true ||
    (typeof user.email === 'string' && user.email.toLowerCase().includes('admin'))
  );
};

exports.getSubscriptions = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.findAll({
      where: { userId: req.user.id },
      include: [Podcast]
    });
    res.json(subscriptions);
  } catch (err) {
    next(err);
  }
};

exports.getAllSubscriptions = async (req, res, next) => {
  try {
    if (!isAdminUser(req.user)) {
      return res.status(403).json({ error: "Доступ запрещен" });
    }

    const includeModels = [Podcast];
    if (User) {
      includeModels.push({
        model: User,
        attributes: ['id', 'email', 'role'],
        required: false
      });
    }

    const subscriptions = await Subscription.findAll({
      include: includeModels,
      order: [['id', 'DESC']]
    });

    res.json(subscriptions);
  } catch (err) {
    next(err);
  }
};

exports.getSubscriptionById = async (req, res, next) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id, { include: Podcast });
    if (!subscription) return res.status(404).json({ error: "Подписка не найдена" });

    if (!isAdminUser(req.user) && subscription.userId !== req.user.id) {
      return res.status(403).json({ error: "Доступ запрещен" });
    }

    res.json(subscription);
  } catch (err) {
    next(err);
  }
};

exports.deleteSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);
    if (!subscription) return res.status(404).json({ error: "Подписка не найдена" });

    if (!isAdminUser(req.user) && subscription.userId !== req.user.id) {
      return res.status(403).json({ error: "Доступ запрещен" });
    }

    const subData = { id: subscription.id, userId: subscription.userId, podcastId: subscription.podcastId };
    await subscription.destroy();

    res.json({ message: "Подписка успешно удалена", subscription: subData });
  } catch (err) {
    next(err);
  }
};

const validateSubscriptionData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.podcastId !== undefined) {
    if (
      typeof data.podcastId !== 'number' ||
      !Number.isInteger(data.podcastId) ||
      data.podcastId <= 0
    ) {
      errors.push("Поле podcastId обязательно и должно быть целым числом больше 0");
    }
  }

  return errors;
};

exports.createSubscription = async (req, res, next) => {
  try {
    const errors = validateSubscriptionData(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const { podcastId } = req.body;
    const userId = req.user.id;

    const podcast = await Podcast.findByPk(podcastId);
    if (!podcast) {
      return res.status(404).json({ error: "Подкаст с указанным ID не найден" });
    }

    const existingSub = await Subscription.findOne({ where: { userId, podcastId } });
    if (existingSub) {
      return res.status(409).json({ error: "Вы уже подписаны на этот подкаст" });
    }

    const subscription = await Subscription.create({ userId, podcastId });
    await subscription.reload({ include: [Podcast] });

    res.status(201).json(subscription);
  } catch (err) {
    next(err);
  }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);
    if (!subscription) return res.status(404).json({ error: "Подписка не найдена" });

    const errors = validateSubscriptionData(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const { podcastId } = req.body;
    const podcast = await Podcast.findByPk(podcastId);
    if (!podcast) {
      return res.status(404).json({ error: "Подкаст с указанным ID не найден" });
    }

    await subscription.update({ podcastId });
    await subscription.reload({ include: [Podcast] });

    res.json(subscription);
  } catch (err) {
    next(err);
  }
};

exports.patchSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);
    if (!subscription) return res.status(404).json({ error: "Подписка не найдена" });

    const errors = validateSubscriptionData(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    if (req.body.podcastId !== undefined) {
      const podcast = await Podcast.findByPk(req.body.podcastId);
      if (!podcast) {
        return res.status(404).json({ error: "Подкаст с указанным ID не найден" });
      }
    }

    await subscription.update(req.body);
    await subscription.reload({ include: [Podcast] });

    res.json(subscription);
  } catch (err) {
    next(err);
  }
};