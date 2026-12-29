import React from 'react';
import { SaungLogo } from '../components/SaungLogo.jsx';
import { LogoutIcon, ShieldIcon } from '../components/Icons.jsx';

const ROLE_META = {
  admin: {
    badge: 'Admin / Owner',
    title: 'Dasbor Admin SIMPROK',
    route: '/dasbor-admin',
    description:
      'Autentikasi berhasil. Anda diarahkan ke Dasbor Admin sesuai hak akses peran Admin/Owner.',
    nextModules: [
      'UC-02 Manajemen Pengguna & Hak Akses (Backend siap oleh Haidar)',
      'UC-03 Manajemen Data Klien (Backend siap oleh Haidar)',
      'UC-04, 05, 06, 13 Proyek & Tim (Integrasi modul Zikra & Mumtaaz)',
      'UC-14, 15, 17 Tagihan, Laporan & Dasbor (Integrasi modul Ardyanza)',
    ],
  },
  tim: {
    badge: 'Anggota Tim',
    title: 'Ruang Kerja Tim Studio',
    route: '/ruang-kerja-tim',
    description:
      'Autentikasi berhasil. Anda diarahkan ke Ruang Kerja Tim untuk mengelola proyek dan revisi.',
    nextModules: [
      'UC-04, 05, 06 Daftar Proyek & Tugas Tim (Zikra & Mumtaaz)',
      'UC-09, 10 Status & Riwayat Revisi (Fathuddin & Lutfi)',
      'UC-13 Diskusi Proyek (Zikra & Mumtaaz)',
    ],
  },
  klien: {
    badge: 'Klien',
    title: 'Portal Klien — Proyek Saya',
    route: '/portal-klien',
    description:
      'Autentikasi berhasil. Akses Anda dibatasi hanya untuk proyek milik akun klien Anda sendiri (NF-02 / UT-03).',
    nextModules: [
      'UC-07 Unggah Aset Klien (Fathuddin & Lutfi)',
      'UC-08, 10 Ajukan & Riwayat Revisi (Fathuddin & Lutfi)',
      'UC-11, 12 Progres & Persetujuan Hasil Akhir (Hasbi & Lutfi)',
      'UC-16 Tagihan & Bukti Bayar (Ardyanza & Lutfi)',
    ],
  },
};

export function DashboardShell({ user, onLogout, isLoggingOut }) {
  const meta = ROLE_META[user.role] || ROLE_META.klien;

  return (
    <div className="shell-page">
      <header className="shell-header">
        <SaungLogo size={28} />
        <div className="shell-header-right">
          <span className="shell-role-pill">{meta.badge}</span>
          <button
            type="button"
            className="shell-logout-btn"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <LogoutIcon />
            <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </header>

      <main className="shell-main">
        <div className="shell-card">
          <div className="shell-verified">
            <ShieldIcon />
            <span>Sesi JWT Aktif &bull; Rute: {meta.route}</span>
          </div>
          <h1 className="shell-title">{meta.title}</h1>
          <p className="shell-desc">{meta.description}</p>

          <div className="shell-user-grid">
            <div className="shell-info-tile">
              <span className="shell-info-label">Nama Lengkap</span>
              <span className="shell-info-value">{user.nama}</span>
            </div>
            <div className="shell-info-tile">
              <span className="shell-info-label">Email</span>
              <span className="shell-info-value">{user.email}</span>
            </div>
            <div className="shell-info-tile">
              <span className="shell-info-label">Peran (Role)</span>
              <span className="shell-info-value shell-capitalize">{user.role}</span>
            </div>
            {user.role === 'klien' && (
              <div className="shell-info-tile">
                <span className="shell-info-label">ID Klien</span>
                <span className="shell-info-value">#{user.id_klien ?? '-'}</span>
              </div>
            )}
          </div>

          <div className="shell-modules">
            <h2 className="shell-modules-title">Kesiapan Integrasi Modul Kelompok</h2>
            <ul>
              {meta.nextModules.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
