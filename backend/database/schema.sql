-- =============================================================================
-- SIMPROK (Saung Digital) - Database Schema
-- Modul: Auth & Pengguna (UC-01, UC-02, UC-03) - PIC Backend: Haidar
-- Entitas Class Diagram: Pengguna, AdminOwner, AnggotaTim, Klien
-- DBMS: PostgreSQL 15+
-- =============================================================================

-- Tipe enumerasi peran pengguna & kategori klien
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('admin', 'tim', 'klien');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'client_category') THEN
    CREATE TYPE client_category AS ENUM ('individu', 'umkm', 'korporat', 'organisasi');
  END IF;
END $$;

-- Tabel utama: Pengguna (superclass)
CREATE TABLE IF NOT EXISTS pengguna (
  id_pengguna   SERIAL PRIMARY KEY,
  nama          VARCHAR(120) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          user_role NOT NULL,
  status_aktif  BOOLEAN NOT NULL DEFAULT TRUE,
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pengguna_email ON pengguna (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_pengguna_role ON pengguna (role);

-- Subclass: AdminOwner (Admin / Pemilik Saung Digital)
CREATE TABLE IF NOT EXISTS admin_owner (
  id_admin      SERIAL PRIMARY KEY,
  id_pengguna   INTEGER NOT NULL UNIQUE REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  jabatan       VARCHAR(100) NOT NULL DEFAULT 'Owner / Admin',
  no_hp         VARCHAR(30),
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Subclass: AnggotaTim (Staf / Desainer / Mitra)
CREATE TABLE IF NOT EXISTS anggota_tim (
  id_anggota    SERIAL PRIMARY KEY,
  id_pengguna   INTEGER NOT NULL UNIQUE REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  posisi        VARCHAR(100) NOT NULL DEFAULT 'Desainer',
  spesialisasi  VARCHAR(120),
  no_hp         VARCHAR(30),
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Subclass: Klien (Profil klien & relasi ke akun login portal klien)
CREATE TABLE IF NOT EXISTS klien (
  id_klien        SERIAL PRIMARY KEY,
  id_pengguna     INTEGER UNIQUE REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  nama_klien      VARCHAR(150) NOT NULL,
  nama_instansi   VARCHAR(150),
  kategori_klien  client_category NOT NULL DEFAULT 'umkm',
  email_kontak    VARCHAR(150),
  no_hp           VARCHAR(30) NOT NULL,
  alamat          TEXT,
  catatan         TEXT,
  status_aktif    BOOLEAN NOT NULL DEFAULT TRUE,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_klien_kategori ON klien (kategori_klien);
CREATE INDEX IF NOT EXISTS idx_klien_pengguna ON klien (id_pengguna);

-- Trigger helper untuk memperbarui kolom diperbarui_pada otomatis
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.diperbarui_pada = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pengguna_updated_at ON pengguna;
CREATE TRIGGER trg_pengguna_updated_at
  BEFORE UPDATE ON pengguna
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_klien_updated_at ON klien;
CREATE TRIGGER trg_klien_updated_at
  BEFORE UPDATE ON klien
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- Modul Brief, Proyek, Tugas, Diskusi, Aset, Revisi (UC-04..UC-10, UC-13)
-- =============================================================================
CREATE TABLE IF NOT EXISTS brief_proyek (
  id_brief        SERIAL PRIMARY KEY,
  id_klien        INTEGER NOT NULL REFERENCES klien(id_klien) ON DELETE RESTRICT,
  judul           VARCHAR(150) NOT NULL,
  jenis_layanan   VARCHAR(100) NOT NULL,
  kebutuhan       TEXT NOT NULL,
  target          TEXT,
  lingkup         TEXT NOT NULL,
  anggaran        NUMERIC(14,2) CHECK (anggaran >= 0),
  deadline        DATE,
  dibuat_oleh     INTEGER REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proyek (
  id_proyek       SERIAL PRIMARY KEY,
  id_klien        INTEGER NOT NULL REFERENCES klien(id_klien) ON DELETE RESTRICT,
  id_brief        INTEGER UNIQUE REFERENCES brief_proyek(id_brief) ON DELETE RESTRICT,
  nama_proyek     VARCHAR(150) NOT NULL,
  deskripsi       TEXT,
  jenis_layanan   VARCHAR(100),
  status          VARCHAR(30) NOT NULL DEFAULT 'terjadwal'
                  CHECK (status IN ('terjadwal','berjalan','menunggu_persetujuan','disetujui','selesai','dibatalkan')),
  tanggal_mulai   DATE,
  tenggat         DATE,
  nilai_kontrak   NUMERIC(14,2) CHECK (nilai_kontrak >= 0),
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_proyek_klien ON proyek (id_klien);

CREATE TABLE IF NOT EXISTS tugas (
  id_tugas        SERIAL PRIMARY KEY,
  id_proyek       INTEGER NOT NULL REFERENCES proyek(id_proyek) ON DELETE CASCADE,
  id_anggota      INTEGER REFERENCES anggota_tim(id_anggota) ON DELETE SET NULL,
  judul           VARCHAR(150) NOT NULL,
  deskripsi       TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'terjadwal'
                  CHECK (status IN ('terjadwal','berjalan','selesai')),
  tenggat         DATE,
  selesai_pada    TIMESTAMPTZ,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tugas_proyek ON tugas (id_proyek);

CREATE TABLE IF NOT EXISTS diskusi (
  id_pesan     SERIAL PRIMARY KEY,
  id_proyek    INTEGER NOT NULL REFERENCES proyek(id_proyek) ON DELETE CASCADE,
  id_pengirim  INTEGER NOT NULL REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  topik        VARCHAR(150) NOT NULL DEFAULT 'Umum',
  isi          TEXT NOT NULL,
  dibuat_pada  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_diskusi_proyek ON diskusi (id_proyek, id_pesan);

CREATE TABLE IF NOT EXISTS aset_klien (
  id_aset       SERIAL PRIMARY KEY,
  id_proyek     INTEGER NOT NULL REFERENCES proyek(id_proyek) ON DELETE CASCADE,
  id_pengunggah INTEGER REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  nama_berkas   VARCHAR(255) NOT NULL,
  nama_simpan   VARCHAR(100) NOT NULL UNIQUE,
  jenis_aset    VARCHAR(20) NOT NULL DEFAULT 'lainnya'
                CHECK (jenis_aset IN ('logo','foto','teks','referensi','lainnya')),
  ekstensi      VARCHAR(10) NOT NULL,
  ukuran_berkas BIGINT NOT NULL,
  catatan       TEXT,
  status        VARCHAR(20) NOT NULL DEFAULT 'ditinjau'
                CHECK (status IN ('ditinjau','diterima','ditolak')),
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS revisi (
  id_revisi     SERIAL PRIMARY KEY,
  id_proyek     INTEGER NOT NULL REFERENCES proyek(id_proyek) ON DELETE CASCADE,
  nomor_revisi  INTEGER NOT NULL,
  judul         VARCHAR(150) NOT NULL,
  deskripsi     TEXT NOT NULL,
  layar_terkait VARCHAR(150),
  status        VARCHAR(20) NOT NULL DEFAULT 'baru'
                CHECK (status IN ('baru','dikerjakan','selesai')),
  tenggat       DATE,
  id_pemohon    INTEGER REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id_proyek, nomor_revisi)
);

CREATE TABLE IF NOT EXISTS revisi_riwayat (
  id_riwayat   SERIAL PRIMARY KEY,
  id_revisi    INTEGER NOT NULL REFERENCES revisi(id_revisi) ON DELETE CASCADE,
  status_lama  VARCHAR(20),
  status_baru  VARCHAR(20) NOT NULL,
  id_pengubah  INTEGER REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  catatan      TEXT,
  dibuat_pada  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifikasi (
  id_notifikasi SERIAL PRIMARY KEY,
  id_pengguna   INTEGER NOT NULL REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  id_proyek     INTEGER REFERENCES proyek(id_proyek) ON DELETE CASCADE,
  tipe          VARCHAR(40) NOT NULL,
  pesan         TEXT NOT NULL,
  dibaca        BOOLEAN NOT NULL DEFAULT FALSE,
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['brief_proyek','proyek','tugas','revisi'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON %I', t, t);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t);
  END LOOP;
END $$;
