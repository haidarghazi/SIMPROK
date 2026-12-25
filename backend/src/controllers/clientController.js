function createClientController(clientService) {
  async function list(req, res, next) {
    try {
      const { kategori, search, status_aktif: statusAktifQuery } = req.query;
      let statusAktif;
      if (statusAktifQuery === 'true') statusAktif = true;
      if (statusAktifQuery === 'false') statusAktif = false;

      const clients = await clientService.listClients({ kategori, search, statusAktif });
      return res.status(200).json({
        success: true,
        data: clients,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function detail(req, res, next) {
    try {
      const client = await clientService.getClientById(req.params.id);
      return res.status(200).json({
        success: true,
        data: client,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function create(req, res, next) {
    try {
      const client = await clientService.createClient(req.body);
      return res.status(201).json({
        success: true,
        message: 'Data klien berhasil ditambahkan.',
        data: client,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function update(req, res, next) {
    try {
      const client = await clientService.updateClient(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: 'Data klien berhasil diperbarui.',
        data: client,
      });
    } catch (err) {
      return next(err);
    }
  }

  return { list, detail, create, update };
}

module.exports = { createClientController };
