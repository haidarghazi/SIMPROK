const { pool, query } = require('../config/db');

const USER_SELECT_COLUMNS = `
  p.id_pengguna,
  p.nama,
  p.email,
  p.role,
  p.status_aktif,
  p.dibuat_pada,
  p.diperbarui_pada,
  k.id_klien,
  k.nama_instansi,
  k.kategori_klien,
  a.jabatan,
  t.posisi,
  t.spesialisasi
`;

const USER_JOINS = `
  FROM pengguna p
  LEFT JOIN admin_owner a ON a.id_pengguna = p.id_pengguna
  LEFT JOIN anggota_tim t ON t.id_pengguna = p.id_pengguna
  LEFT JOIN klien k ON k.id_pengguna = p.id_pengguna
`;

async function findByEmailWithPassword(email) {
  const result = await query(
    `SELECT
       ${USER_SELECT_COLUMNS},
       p.password_hash
     ${USER_JOINS}
     WHERE LOWER(p.email) = LOWER($1)
     LIMIT 1`,
    [email]
  );
  return result.rows[0] || null;
}

async function findById(idPengguna) {
  const result = await query(
    `SELECT ${USER_SELECT_COLUMNS}
     ${USER_JOINS}
     WHERE p.id_pengguna = $1
     LIMIT 1`,
    [idPengguna]
  );
  return result.rows[0] || null;
}

async function findAll({ role, search, statusAktif } = {}) {
  const conditions = [];
  const params = [];

  if (role) {
    params.push(role);
    conditions.push(`p.role = $${params.length}`);
  }

  if (typeof statusAktif === 'boolean') {
    params.push(statusAktif);
    conditions.push(`p.status_aktif = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(LOWER(p.nama) LIKE LOWER($${params.length}) OR LOWER(p.email) LIKE LOWER($${params.length}))`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT ${USER_SELECT_COLUMNS}
     ${USER_JOINS}
     ${whereClause}
     ORDER BY p.dibuat_pada DESC`,
    params
  );
  return result.rows;
}

async function syncRoleProfile(client, idPengguna, role, data = {}) {
  if (role === 'admin') {
    await client.query(
      `INSERT INTO admin_owner (id_pengguna, jabatan, no_hp)
       VALUES ($1, $2, $3)
       ON CONFLICT (id_pengguna)
       DO UPDATE SET
         jabatan = COALESCE($4, admin_owner.jabatan),
         no_hp = COALESCE($5, admin_owner.no_hp)`,
      [
        idPengguna,
        data.jabatan || 'Owner / Admin',
        data.no_hp || null,
        data.jabatan || null,
        data.no_hp || null,
      ]
    );
  } else if (role === 'tim') {
    await client.query(
      `INSERT INTO anggota_tim (id_pengguna, posisi, spesialisasi, no_hp)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id_pengguna)
       DO UPDATE SET
         posisi = COALESCE($5, anggota_tim.posisi),
         spesialisasi = COALESCE($6, anggota_tim.spesialisasi),
         no_hp = COALESCE($7, anggota_tim.no_hp)`,
      [
        idPengguna,
        data.posisi || 'Desainer',
        data.spesialisasi || null,
        data.no_hp || null,
        data.posisi || null,
        data.spesialisasi || null,
        data.no_hp || null,
      ]
    );
  } else if (role === 'klien') {
    await client.query(
      `INSERT INTO klien (id_pengguna, nama_klien, nama_instansi, kategori_klien, email_kontak, no_hp, alamat)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id_pengguna)
       DO UPDATE SET
         nama_klien = COALESCE($8, klien.nama_klien),
         nama_instansi = COALESCE($9, klien.nama_instansi),
         no_hp = COALESCE($10, klien.no_hp)`,
      [
        idPengguna,
        data.nama || 'Klien',
        data.nama_instansi || null,
        data.kategori_klien || 'umkm',
        data.email || null,
        data.no_hp || '-',
        data.alamat || null,
        data.nama || null,
        data.nama_instansi || null,
        data.no_hp || null,
      ]
    );
  }
}

async function createUser(data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const insertResult = await client.query(
      `INSERT INTO pengguna (nama, email, password_hash, role, status_aktif)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id_pengguna`,
      [data.nama, data.email, data.password_hash, data.role, data.status_aktif ?? true]
    );

    const idPengguna = insertResult.rows[0].id_pengguna;
    await syncRoleProfile(client, idPengguna, data.role, data);

    await client.query('COMMIT');
    return findById(idPengguna);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateUser(idPengguna, updates) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const fields = [];
    const params = [];

    if (updates.nama !== undefined) {
      params.push(updates.nama);
      fields.push(`nama = $${params.length}`);
    }
    if (updates.email !== undefined) {
      params.push(updates.email);
      fields.push(`email = $${params.length}`);
    }
    if (updates.password_hash !== undefined) {
      params.push(updates.password_hash);
      fields.push(`password_hash = $${params.length}`);
    }
    if (updates.role !== undefined) {
      params.push(updates.role);
      fields.push(`role = $${params.length}`);
    }
    if (updates.status_aktif !== undefined) {
      params.push(updates.status_aktif);
      fields.push(`status_aktif = $${params.length}`);
    }

    if (fields.length > 0) {
      params.push(idPengguna);
      await client.query(
        `UPDATE pengguna SET ${fields.join(', ')} WHERE id_pengguna = $${params.length}`,
        params
      );
    }

    const currentResult = await client.query(
      'SELECT role, nama, email FROM pengguna WHERE id_pengguna = $1',
      [idPengguna]
    );

    if (currentResult.rows[0]) {
      const targetRole = updates.role || currentResult.rows[0].role;
      await syncRoleProfile(client, idPengguna, targetRole, {
        ...currentResult.rows[0],
        ...updates,
      });
    }

    await client.query('COMMIT');
    return findById(idPengguna);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateStatus(idPengguna, statusAktif) {
  await query(
    `UPDATE pengguna SET status_aktif = $1 WHERE id_pengguna = $2`,
    [statusAktif, idPengguna]
  );
  return findById(idPengguna);
}

module.exports = {
  findByEmailWithPassword,
  findById,
  findAll,
  createUser,
  updateUser,
  updateStatus,
};
