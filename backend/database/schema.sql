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
