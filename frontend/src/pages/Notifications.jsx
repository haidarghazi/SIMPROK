
import React, { useState } from 'react';
import { useData, date, send } from '../components/ui.jsx';

const TYPE_LABELS = {
  pengingat_tagihan: 'Pengingat Tagihan',
  revisi_baru: 'Revisi Baru',
  revisi_status: 'Pembaruan Status Revisi',
  persetujuan_proyek: 'Persetujuan Proyek',
  pembayaran_masuk: 'Bukti Pembayaran Masuk',
  verifikasi_pembayaran: 'Verifikasi Pembayaran',
};

export function Notifications() {
  const notifications = useData('/notifications');
  const data = notifications.data || [];

  const [error, setError] = useState('');
  const [loadingId, setLoadingId] = useState(null);

  const markAsRead = async (item) => {
    if (item.dibaca || loadingId) return;

    setError('');
    setLoadingId(item.id_notifikasi);

    try {
      await send(`/notifications/${item.id_notifikasi}/read`, 'PATCH');
      await notifications.load();

      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setError(err.message || 'Gagal memperbarui notifikasi.');
    } finally {
      setLoadingId(null);
    }
  };

  if (notifications.error) {
    return (
      <section className="card">
        <p className="err">{notifications.error}</p>
      </section>
    );
  }

  if (!notifications.data) {
    return <section className="card">Memuat notifikasi...</section>;
  }

  return (
    <>
      <div className="row between">
        <div>
          <h1>Notifikasi</h1>
          <p className="muted">
            Informasi terbaru mengenai proyek, revisi, persetujuan, dan tagihan Anda.
          </p>
        </div>
        <button className="btn ghost" onClick={() => notifications.load()}>
          Muat Ulang
        </button>
      </div>

      {error && (
        <section className="card">
          <p className="err">{error}</p>
        </section>
      )}

      <section className="card">
        {data.length === 0 ? (
          <p className="muted">Belum ada notifikasi.</p>
        ) : (
          data.map((item) => (
            <button
              type="button"
              key={item.id_notifikasi}
              className={`notification-item ${!item.dibaca ? 'unread' : 'read'}`}
              onClick={() => markAsRead(item)}
              disabled={loadingId === item.id_notifikasi}
            >
              <div className="grow">
                <div className="row between">
                  <b>
                    {TYPE_LABELS[item.tipe] || item.tipe || 'Informasi'}
                  </b>

                  {!item.dibaca && (
                    <span className="notification-new">Baru</span>
                  )}
                </div>

                <p>{item.pesan}</p>

                <span className="muted">
                  {item.nama_proyek ? `${item.nama_proyek} · ` : ''}
                  {date(item.dibuat_pada)}
                </span>
              </div>
            </button>
          ))
        )}
      </section>
    </>
  );
}
