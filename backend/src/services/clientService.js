const { AppError } = require('../utils/errors');

function createClientService({ clientRepository }) {
  async function listClients(filters) {
    return clientRepository.findAll(filters);
  }

  async function getClientById(id) {
    const client = await clientRepository.findById(id);
    if (!client) {
      throw new AppError(404, 'Data klien tidak ditemukan.', 'NOT_FOUND');
    }
    const riwayatProyek = await clientRepository.findProjectHistoryByClientId(id);
    return {
      ...client,
      riwayat_proyek: riwayatProyek,
    };
  }

  async function createClient(payload) {
    return clientRepository.createClient(payload);
  }

  async function updateClient(id, payload) {
    const existing = await clientRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Data klien tidak ditemukan.', 'NOT_FOUND');
    }
    return clientRepository.updateClient(id, payload);
  }

  return {
    listClients,
    getClientById,
    createClient,
    updateClient,
  };
}

module.exports = { createClientService };
