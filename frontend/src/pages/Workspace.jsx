
import React, { useState, useEffect } from 'react';
import { SaungLogo } from '../components/SaungLogo.jsx';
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

  const projects = useData('/projects');
  const notifications = useData('/notifications');
    useEffect(() => {
    notifications.load();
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
      <header className="nav">
        <SaungLogo size={28} variant={studio ? 'dark' : 'light'} />

        <nav>
          {nav.map(([k, l]) => (
            <button
              key={k}
              className={
                page === k || (page === 'detail' && k === 'proyek')
                  ? 'on'
                  : ''
              }
              onClick={() => go(k)}
            >
              {l}
              {k === 'notifications' && unreadCount > 0 && (
                <span className="notification-dot" />
              )}
            </button>
          ))}
        </nav>

        <div className="who">
          <b>{user.nama}</b>
          <span>{user.nama_instansi || user.jabatan || user.posisi}</span>
          <button onClick={onLogout} disabled={isLoggingOut}>
            Keluar
          </button>
        </div>
      </header>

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
