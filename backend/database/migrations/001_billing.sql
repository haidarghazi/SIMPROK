
-- =========================================================
-- SIMPROK - Modul Tagihan & Pembayaran (UC-14, UC-15, UC-16)
-- Migration 001
-- =========================================================

CREATE TABLE IF NOT EXISTS tagihan (
  id_tagihan SERIAL PRIMARY KEY,
  id_proyek INTEGER NOT NULL
    REFERENCES proyek(id_proyek) ON DELETE RESTRICT,
  nomor_faktur VARCHAR(50) NOT NULL UNIQUE,
  keterangan VARCHAR(255) NOT NULL,
  nominal NUMERIC(14,2) NOT NULL CHECK (nominal > 0),
  tanggal_terbit DATE NOT NULL DEFAULT CURRENT_DATE,
  tanggal_jatuh_tempo DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'belum_lunas'
    CHECK (status IN (
      'belum_lunas',
      'verifikasi_bukti',
      'jatuh_tempo',
      'lunas'
    )),
  dibuat_oleh INTEGER
    REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (tanggal_jatuh_tempo >= tanggal_terbit)
);

CREATE INDEX IF NOT EXISTS idx_tagihan_proyek
  ON tagihan(id_proyek);

CREATE INDEX IF NOT EXISTS idx_tagihan_status
  ON tagihan(status);

CREATE INDEX IF NOT EXISTS idx_tagihan_jatuh_tempo
  ON tagihan(tanggal_jatuh_tempo);

CREATE TABLE IF NOT EXISTS pembayaran (
  id_pembayaran SERIAL PRIMARY KEY,
  id_tagihan INTEGER NOT NULL
    REFERENCES tagihan(id_tagihan) ON DELETE RESTRICT,
  nama_berkas VARCHAR(255) NOT NULL,
  nama_simpan VARCHAR(100) NOT NULL UNIQUE,
  tipe_berkas VARCHAR(100) NOT NULL,
  ukuran_berkas BIGINT NOT NULL CHECK (ukuran_berkas > 0),
  tanggal_bayar DATE NOT NULL DEFAULT CURRENT_DATE,
  nominal_bayar NUMERIC(14,2) NOT NULL CHECK (nominal_bayar > 0),
  status_verifikasi VARCHAR(20) NOT NULL DEFAULT 'menunggu'
    CHECK (status_verifikasi IN ('menunggu', 'disetujui', 'ditolak')),
  catatan_verifikasi TEXT,
  id_pengunggah INTEGER
    REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  id_verifikator INTEGER
    REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
  diverifikasi_pada TIMESTAMPTZ,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pembayaran_tagihan
  ON pembayaran(id_tagihan);

CREATE INDEX IF NOT EXISTS idx_pembayaran_status
  ON pembayaran(status_verifikasi);

-- Trigger pembaruan otomatis
DROP TRIGGER IF EXISTS trg_tagihan_updated_at ON tagihan;

CREATE TRIGGER trg_tagihan_updated_at
  BEFORE UPDATE ON tagihan
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
