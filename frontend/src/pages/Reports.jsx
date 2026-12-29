
import React from 'react';
import { useData, rupiah, date } from '../components/ui.jsx';

export function Reports() {
  const reports = useData('/reports');
  const data = reports.data;

  if (reports.error) {
    return (
      <section className="card">
        <p className="err">{reports.error}</p>
      </section>
    );
  }

  if (!data) {
    return <section className="card">Memuat laporan...</section>;
  }

  const { summary, payment_history = [], invoice_statuses = [] } = data;

  const stats = [
    ['Total Tagihan', summary.total_tagihan],
    ['Total Nominal', rupiah(summary.total_nominal)],
    ['Sudah Lunas', rupiah(summary.total_lunas)],
    ['Belum Lunas', rupiah(summary.total_belum_lunas)],
  ];

  const statusLabel = (status) => {
    const labels = {
      belum_lunas: 'Belum Lunas',
      lunas: 'Lunas',
      jatuh_tempo: 'Jatuh Tempo',
      verifikasi_bukti: 'Menunggu Verifikasi',
      disetujui: 'Disetujui',
      ditolak: 'Ditolak',
      menunggu: 'Menunggu',
    };

    return labels[status] || status;
  };

  const exportCSV = () => {
    const headers = [
      'Tanggal',
      'Nomor Faktur',
      'Keterangan',
      'Proyek',
      'Klien',
      'Nominal',
      'Status',
      'Catatan Verifikasi',
    ];

    const rows = payment_history.map((item) => [
      item.tanggal_bayar,
      item.nomor_faktur,
      item.keterangan,
      item.nama_proyek,
      item.nama_klien,
      item.nominal_bayar,
      statusLabel(item.status_verifikasi),
      item.catatan_verifikasi || '-',
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\r\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'laporan-keuangan-saung-digital.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="row between">
        <div>
          <h1>Laporan Keuangan</h1>
          <p className="muted">
            Ringkasan tagihan dan riwayat pembayaran Saung Digital.
          </p>
        </div>

        <button
          className="btn"
          onClick={exportCSV}
          disabled={payment_history.length === 0}
        >
          Unduh Laporan CSV
        </button>
      </div>

      <div className="stats report-stats">
        {stats.map(([label, value]) => (
          <section className="card" key={label}>
            <span className="muted">{label}</span>
            <h2>{value}</h2>
          </section>
        ))}
      </div>

      <div className="split">
        <section className="card">
          <h2>Ringkasan Status Tagihan</h2>

          {invoice_statuses.length === 0 ? (
            <p className="muted">Belum ada data tagihan.</p>
          ) : (
            invoice_statuses.map((item) => (
              <div className="item" key={item.status}>
                <div className="grow">
                  <b>{statusLabel(item.status)}</b>
                  <p className="muted">{item.jumlah} tagihan</p>
                </div>
                <b>{rupiah(item.total_nominal)}</b>
              </div>
            ))
          )}
        </section>

        <section className="card">
          <h2>Jumlah Tagihan</h2>
          <div className="item">
            <span>Belum Lunas</span>
            <b>{summary.jumlah_belum_lunas}</b>
          </div>
          <div className="item">
            <span>Jatuh Tempo</span>
            <b>{summary.jumlah_jatuh_tempo}</b>
          </div>
          <div className="item">
            <span>Menunggu Verifikasi</span>
            <b>{summary.jumlah_menunggu_verifikasi}</b>
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Riwayat Pembayaran</h2>

        {payment_history.length === 0 ? (
          <p className="muted">Belum ada riwayat pembayaran.</p>
        ) : (
          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>No. Faktur</th>
                  <th>Proyek</th>
                  <th>Klien</th>
                  <th>Nominal</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payment_history.map((item) => (
                  <tr key={item.id_pembayaran}>
                    <td>{date(item.tanggal_bayar)}</td>
                    <td>{item.nomor_faktur}</td>
                    <td>{item.nama_proyek}</td>
                    <td>{item.nama_klien}</td>
                    <td>{rupiah(item.nominal_bayar)}</td>
                    <td>
                      <span className={`report-status ${item.status_verifikasi}`}>
                        {statusLabel(item.status_verifikasi)}
                      </span>
                      {item.catatan_verifikasi && (
                        <small className="muted">
                          {item.catatan_verifikasi}
                        </small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
