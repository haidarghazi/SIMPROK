const bcrypt = require('bcrypt');
const { AppError } = require('../utils/errors');
const env = require('../config/env');

function createUserService({ userRepository }) {
  async function listUsers(filters) {
    return userRepository.findAll(filters);
  }

  async function getUserById(id) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new AppError(404, 'Pengguna tidak ditemukan.', 'NOT_FOUND');
    }
    return user;
  }

  async function createUser(payload) {
    const existing = await userRepository.findByEmailWithPassword(payload.email);
    if (existing) {
      throw new AppError(409, 'Email sudah terdaftar. Gunakan email lain.', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(payload.password, env.bcryptSaltRounds);
    return userRepository.createUser({
      ...payload,
      email: payload.email.toLowerCase(),
      password_hash: passwordHash,
    });
  }

  async function updateUser(id, payload) {
    const existing = await userRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Pengguna tidak ditemukan.', 'NOT_FOUND');
    }

    if (payload.email && payload.email.toLowerCase() !== existing.email.toLowerCase()) {
      const emailOwner = await userRepository.findByEmailWithPassword(payload.email);
      if (emailOwner && Number(emailOwner.id_pengguna) !== Number(id)) {
        throw new AppError(409, 'Email sudah digunakan oleh akun lain.', 'EMAIL_EXISTS');
      }
    }

    const updates = { ...payload };
    if (payload.password) {
      updates.password_hash = await bcrypt.hash(payload.password, env.bcryptSaltRounds);
      delete updates.password;
    }

    return userRepository.updateUser(id, updates);
  }

  async function setUserStatus(id, statusAktif, actingUserId) {
    const existing = await userRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Pengguna tidak ditemukan.', 'NOT_FOUND');
    }

    if (Number(id) === Number(actingUserId) && statusAktif === false) {
      throw new AppError(
        400,
        'Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang digunakan.',
        'CANNOT_DEACTIVATE_SELF'
      );
    }

    return userRepository.updateStatus(id, statusAktif);
  }

  return {
    listUsers,
    getUserById,
    createUser,
    updateUser,
    setUserStatus,
  };
}

module.exports = { createUserService };
