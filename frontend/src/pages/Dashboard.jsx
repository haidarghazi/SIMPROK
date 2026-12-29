
import React from 'react';
import { useData, rupiah, date, Pill } from '../components/ui.jsx';

export function Dashboard() {
  const dashboard = useData('/dashboard');
  const data = dashboard.data;

  if (dashboard.error) {
    return <section className="card"><p className="err">{dashboard.error}</p></section>;
  }

  if (!data) {
    return <section className="card">Memuat dashboard...</section>;
  }

  const { summary, priorities = [], activities = [] } = data;

  const stats = [
    ['Proyek Aktif', summary.proyek_aktif],
    ['Menunggu Review', summary.menunggu_review],
    ['Tagihan Berjalan', rupiah(summary.tagihan_berjalan)],
    ['Klien Terdaftar', summary.klien_terdaftar],
  ];

  return (
    <>
      <h1>Dashboard Admin</h1>
      <p className="muted">Ringkasan aktivitas Saung Digital.</p>

      <div className="stats">
        {stats.map(([label, value]) => (
          <section className="card" key={label}>
            <span className="muted">{label}</span>
            <h2>{value ?? 0}</h2>
          </section>
        ))}
      </div>

      <div className="split">
        <section className="card">
          <h2>Proyek Prioritas</h2>
          {priorities.length === 0 ? (
            <p className="muted">Belum ada proyek prioritas.</p>
          ) : priorities.map((project) => (
            <div className="item" key={project.id_proyek}>
              <div className="grow">
                <b>{project.nama_proyek}</b>
                <span className="muted">
                  {project.nama_klien} · Tenggat: {date(project.tenggat)}
                </span>
              </div>
              <Pill v={project.status} />
            </div>
          ))}
        </section>

        <section className="card">
          <h2>Aktivitas Terbaru</h2>
          {activities.length === 0 ? (
            <p className="muted">Belum ada aktivitas terbaru.</p>
          ) : activities.map((activity) => (
            <div className="item" key={activity.id_notifikasi}>
              <div className="grow">
                <b>{activity.nama_pengguna}</b>
                <p>{activity.pesan}</p>
                <span className="muted">{date(activity.dibuat_pada)}</span>
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
