const { AppError } = require('../utils/errors');
const { validateFileContent } = require('../utils/fileValidation');

// Jangan bocorkan nama berkas di server.
const publicAsset = ({ nama_simpan: _hidden, ...asset }) => asset;

function createAssetService({ assetRepository, fileStorage }) {
  async function get(id) {
    const asset = await assetRepository.findById(id);
    if (!asset) throw new AppError(404, 'Aset tidak ditemukan.', 'NOT_FOUND');
    return asset;
  }

  return {
    get,
    publicAsset,
    async list(idProyek) {
      return (await assetRepository.findByProject(idProyek)).map(publicAsset);
    },
    async upload(idProyek, file, fields, user) {
      try {
        const ekstensi = await validateFileContent(file);
        const asset = await assetRepository.create({
          ...fields,
          id_proyek: idProyek,
          id_pengunggah: user.id_pengguna,
          nama_berkas: file.originalname,
          nama_simpan: file.filename,
          ekstensi,
          ukuran_berkas: file.size,
        });
        return publicAsset(asset);
      } catch (err) {
        await fileStorage.remove(file.filename);
        throw err;
      }
    },
    async downloadPath(asset) {
      if (!(await fileStorage.exists(asset.nama_simpan))) {
        throw new AppError(404, 'Berkas tidak ditemukan di server.', 'FILE_MISSING');
      }
      return fileStorage.path(asset.nama_simpan);
    },
    async setStatus(id, status) {
      await get(id);
      return publicAsset(await assetRepository.update(id, { status }));
    },
    // Admin bebas; pengunggah hanya selama berkas belum direview.
    async remove(asset, user) {
      const own = Number(asset.id_pengunggah) === Number(user.id_pengguna);
      if (user.role !== 'admin' && !(own && asset.status === 'ditinjau')) {
        throw new AppError(403, 'Aset ini tidak dapat Anda hapus.', 'FORBIDDEN');
      }
      await assetRepository.remove(asset.id_aset);
      await fileStorage.remove(asset.nama_simpan);
    },
  };
}

module.exports = { createAssetService };
