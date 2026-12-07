const { User } = require('../models');
const bcrypt = require('bcrypt');

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] }
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

exports.getUserById = async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: "Некорректный ID пользователя" });
    }

    if (req.user.role !== 'admin' && req.user.id !== targetId) {
      return res.status(403).json({ error: "Доступ запрещен" });
    }

    const user = await User.findByPk(targetId, {
      attributes: { exclude: ['password'] }
    });
    if (!user) return res.status(404).json({ error: "Пользователь не найден" });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: "Пользователь не найден" });

    await user.destroy();
    res.json({ message: "Пользователь успешно удален" });
  } catch (err) {
    next(err);
  }
};

const validateUserData = (data, { requireEmail = true, requirePassword = true } = {}) => {
  const errors = [];

  if (requireEmail || data.email !== undefined) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (typeof data.email !== 'string' || !emailRegex.test(data.email.trim()) || data.email.trim().length > 100) {
      errors.push("Поле email обязательно и должно быть валидным адресом почты (до 100 символов)");
    }
  }

  if (requirePassword || data.password !== undefined) {
    if (typeof data.password !== 'string' || data.password.length < 6 || data.password.length > 100) {
      errors.push("Поле password обязательно и должно содержать от 6 до 100 символов");
    }
  }

  if (data.role !== undefined && !['user', 'admin'].includes(data.role)) {
    errors.push("Поле role должно иметь значение 'user' или 'admin'");
  }

  return errors;
};

exports.createUser = async (req, res, next) => {
  try {
    const errors = validateUserData(req.body, { requireEmail: true, requirePassword: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const cleanEmail = req.body.email.trim().toLowerCase();
    const existing = await User.findOne({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(409).json({ error: "Пользователь с таким email уже существует" });
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({
      email: cleanEmail,
      passwordHash,
      role: req.body.role || 'user'
    });

    res.status(201).json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: "Пользователь не найден" });

    const hasPassword = req.body.password !== undefined;
    const errors = validateUserData(req.body, { requireEmail: true, requirePassword: hasPassword });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const updateData = {
      email: req.body.email.trim().toLowerCase(),
      ...(req.body.role !== undefined && { role: req.body.role })
    };
    if (hasPassword) {
      updateData.passwordHash = await bcrypt.hash(req.body.password, 10);
    }

    await user.update(updateData);
    res.json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
};

exports.patchUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: "Пользователь не найден" });

    const errors = validateUserData(req.body, { requireEmail: false, requirePassword: false });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(". ") });
    }

    const updateData = {};
    if (req.body.email !== undefined) updateData.email = req.body.email.trim().toLowerCase();
    if (req.body.role !== undefined) updateData.role = req.body.role;
    if (req.body.password !== undefined) {
      updateData.passwordHash = await bcrypt.hash(req.body.password, 10);
    }

    await user.update(updateData);
    res.json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
};