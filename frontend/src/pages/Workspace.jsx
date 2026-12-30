
import React, { useState, useEffect } from 'react';
import { SaungLogo } from '../components/SaungLogo.jsx';
import { BellIcon, CloseIcon, LogoutIcon, MenuIcon } from '../components/Icons.jsx';
import { useData, code, Status } from '../components/ui.jsx';
import { Projects, Briefs } from './Projects.jsx';
import { ProjectDetail } from './ProjectDetail.jsx';
import { Revisions } from './Revisions.jsx';
import { Assets } from './Assets.jsx';
import { Chat } from './Chat.jsx';
import { Dashboard } from './Dashboard.jsx';
import { Billing } from './Billing.jsx';
import { Notifications } from './Notifications.jsx';
import { Reports } from './Reports.jsx';
import '../workspace.css';

export function Workspace({ user, onLogout, isLoggingOut }) {
  const studio = user.role !== 'klien';
  const admin = user.role === 'admin';
  const [page, setPage] = useState(admin ? 'dashboard' : 'proyek');
  const [id, setId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const projects = useData('/projects');
  const notifications = useData('/notifications');
  useEffect(() => {
    notifications.load();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const unreadCount = (notifications.data || []).filter(
    (item) => !item.dibaca
  ).length;

  useEffect(() => {
    const refreshNotifications = () => notifications.load();

    window.addEventListener('notifications-updated', refreshNotifications);

    return () => {
      window.removeEventListener('notifications-updated', refreshNotifications);
    };
  }, []);

  const active = id ?? projects.data?.[0]?.id_proyek;

  const nav = [
    ...(admin
      ? [
          ['dashboard', 'Dashboard'],
          ['billing', 'Kelola Tagihan'],
          ['reports', 'Laporan'],
        ]
      : studio
        ? []
        : [['billing', 'Tagihan & Pembayaran']]),
    ['notifications', 'Notifikasi'],
    ['proyek', studio ? 'Proyek' : 'Proyek Saya'],
    ...(studio ? [['brief', 'Brief']] : []),
    ['revisi', 'Detail Revisi'],
    ['aset', 'Unggah Aset'],
    ['diskusi', 'Diskusi Proyek'],
  ];

  const go = (p, projectId = null) => {
    if (projectId !== null && projectId !== undefined) {
      setId(projectId);
    }
    setPage(p);
    setMenuOpen(false);
    projects.load();

    if (p === 'notifications') {
      notifications.load();
    }
  };

  const perProject = ['revisi', 'aset', 'diskusi'].includes(page);

  const open = (v) => {
    setId(v);
    setPage('detail');
  };

  return (
    <div className={studio ? 'app studio' : 'app'}>
      <header className={`nav${menuOpen ? ' menu-open' : ''}`}>
        <div className="nav-top">
          <button
            type="button"
            className="nav-brand-btn"
            onClick={() => go(admin ? 'dashboard' : 'proyek')}
            aria-label="Kembali ke halaman utama"
          >
            <SaungLogo size={26} variant={studio ? 'dark' : 'light'} />
          </button>

          <div className="nav-mobile-actions">
            <button
              type="button"
              className={`nav-icon-btn ${page === 'notifications' ? 'on' : ''}`}
              onClick={() => go('notifications')}
              aria-label={unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
              title="Notifikasi"
            >
              <BellIcon />
              {unreadCount > 0 && <span className="notification-dot" aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="nav-toggle-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="workspace-nav-panel"
              aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
              <span>{menuOpen ? 'Tutup' : 'Menu'}</span>
            </button>
          </div>
        </div>

        <div id="workspace-nav-panel" className={`nav-panel${menuOpen ? ' open' : ''}`}>
          <nav aria-label="Navigasi utama">
            {nav.map(([k, l]) => (
              <button
                type="button"
                key={k}
                className={
                  page === k || (page === 'detail' && k === 'proyek')
                    ? 'on'
                    : ''
                }
                onClick={() => go(k)}
              >
                <span>{l}</span>
                {k === 'notifications' && unreadCount > 0 && (
                  <span className="notification-badge" aria-label={`${unreadCount} belum dibaca`}>
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="who">
            <div className="who-info">
              <b>{user.nama}</b>
              <span>{user.nama_instansi || user.jabatan || user.posisi}</span>
            </div>
            <button
              type="button"
              className="logout-btn"
              onClick={() => {
                setMenuOpen(false);
                onLogout();
              }}
              disabled={isLoggingOut}
            >
              <LogoutIcon />
              <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="nav-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <main>
        {page === 'dashboard' && admin && <Dashboard />}

        {page === 'billing' && (admin || !studio) && <Billing user={user} />}

        {page === 'reports' && admin && <Reports />}

        {page === 'notifications' && <Notifications />}

        {page === 'proyek' && <Projects user={user} open={open} go={go} />}

        {page === 'brief' && studio && <Briefs />}

        {page === 'detail' && (
          <ProjectDetail
            id={active}
            user={user}
            back={() => go('proyek')}
            go={go}
          />
        )}

        {perProject && (
          !active ? (
            <Status q={projects} empty="Belum ada proyek." />
          ) : (
            <>
              <label>
                Proyek
                <select
                  value={active}
                  onChange={(e) => setId(Number(e.target.value))}
                >
                  {projects.data?.map((p) => (
                    <option key={p.id_proyek} value={p.id_proyek}>
                      {code('PRJ', p.id_proyek)} {p.nama_proyek}
                    </option>
                  ))}
                </select>
              </label>

              {page === 'revisi' && (
                <Revisions key={active} id={active} user={user} />
              )}

              {page === 'aset' && (
                <Assets key={active} id={active} user={user} />
              )}

              {page === 'diskusi' && (
                <>
                  <h1>Diskusi Proyek</h1>
                  <section className="card">
                    <Chat key={active} id={active} user={user} />
                  </section>
                </>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
