
import React, { useEffect, useState } from 'react';
import {
  useData,
  send,
  rupiah,
  date,
  Pill,
  Modal,
} from '../components/ui.jsx';
import { getStoredToken } from '../services/api.js';

export function Billing({ user }) {
  const studio = user.role !== 'klien';
  const admin = user.role === 'admin';

  const invoices = useData('/invoices');
  const projects = useData(studio ? '/projects' : null);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('semua');
  const [showModal, setShowModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const detail = useData(
    selectedInvoice ? `/invoices/${selectedInvoice}` : null
  );

  useEffect(() => {
    if (!studio && !selectedInvoice && invoices.data?.length) {
      const preferred =
        invoices.data.find((item) =>
          ['belum_lunas', 'jatuh_tempo'].includes(item.status)
        ) || invoices.data[0];
      if (preferred) {
        setSelectedInvoice(preferred.id_tagihan);
      }
    }
  }, [studio, selectedInvoice, invoices.data]);

  const rows = (invoices.data || []).filter((item) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      item.nomor_faktur?.toLowerCase().includes(keyword) ||
      item.nama_klien?.toLowerCase().includes(keyword) ||
      item.nama_proyek?.toLowerCase().includes(keyword);

    const matchesStatus =
      filter === 'semua' || item.status === filter;

    return matchesSearch && matchesStatus;
  });

  const total = (invoices.data || []).reduce(
    (sum, item) => sum + Number(item.nominal || 0),
    0
  );

  const paid = (invoices.data || [])
    .filter((item) => item.status === 'lunas')
    .reduce((sum, item) => sum + Number(item.nominal || 0), 0);

  const pending = (invoices.data || [])
    .filter((item) => item.status === 'verifikasi_bukti')
    .reduce((sum, item) => sum + Number(item.nominal || 0), 0);

  async function createInvoice(data) {
    await send('/invoices', 'POST', {
      ...data,
      id_proyek: Number(data.id_proyek),
      nominal: Number(data.nominal),
    });

    await invoices.load();
  }

  async function uploadProof(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    const form = event.currentTarget;
    const formData = new FormData(form);

    setLoading(true);

    try {
      await send(
        `/invoices/${selectedInvoice}/payments`,
        'POST',
        formData
      );

      setMessage('Bukti pembayaran berhasil dikirim.');
      form.reset();

      await invoices.load();
      await detail.load();
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyPayment(paymentId, status) {
    setError('');
    setMessage('');

    let catatan = '';

    if (status === 'ditolak') {
      catatan = window.prompt('Masukkan alasan penolakan:');

      if (catatan === null) return;

      if (!catatan.trim()) {
        setError('Alasan penolakan wajib diisi.');
        return;
      }
    }

    setLoading(true);

    try {
      await send(`/payments/${paymentId}/verification`, 'PATCH', {
        status_verifikasi: status,
        catatan_verifikasi: catatan || null,
      });

      setMessage(
        status === 'disetujui'
          ? 'Pembayaran berhasil disetujui. Status tagihan kini Lunas.'
          : 'Pembayaran berhasil ditolak.'
      );

      await invoices.load();
      await detail.load();
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function sendReminder(invoiceId = selectedInvoice) {
    if (!invoiceId) return;
    setSelectedInvoice(invoiceId);
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await send(`/invoices/${invoiceId}/reminders`, 'POST');

      setMessage('Pengingat tagihan berhasil dikirim ke klien.');

      await invoices.load();
      if (selectedInvoice === invoiceId) {
        await detail.load();
      }
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openProof(paymentId) {
    setError('');

    const tab = window.open('', '_blank');

    try {
      const response = await fetch(
        `/api/payments/${paymentId}/proof`,
        {
          headers: {
            Authorization: `Bearer ${getStoredToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Bukti pembayaran gagal dibuka.');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (tab) {
        tab.location.href = url;
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = `bukti-pembayaran-${paymentId}`;
        link.click();
      }

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      if (tab) tab.close();
      setError(err.message);
    }
  }

  return (
    <>
      <div className="row between">
        <div>
          <h1>{studio ? 'Kelola Tagihan' : 'Tagihan Saya'}</h1>
          <p className="muted">
            {studio
              ? 'Kelola faktur dan verifikasi pembayaran klien.'
              : 'Lihat tagihan proyek dan kirim bukti pembayaran.'}
          </p>
        </div>

        {admin && (
          <button className="btn" onClick={() => setShowModal(true)}>
            + Buat Tagihan
          </button>
        )}
      </div>

      {studio && (
        <div className="stats">
          <section className="card">
            <span className="muted">Total Tagihan</span>
            <h2>{rupiah(total)}</h2>
            <small>{invoices.data?.length || 0} faktur</small>
          </section>

          <section className="card">
            <span className="muted">Menunggu Verifikasi</span>
            <h2>{rupiah(pending)}</h2>
          </section>

          <section className="card">
            <span className="muted">Sudah Terbayar</span>
            <h2>{rupiah(paid)}</h2>
          </section>

          <section className="card">
            <span className="muted">Belum Lunas</span>
            <h2>
              {(invoices.data || []).filter(
                (item) => item.status === 'belum_lunas'
              ).length}
            </h2>
          </section>
        </div>
      )}

      <section className="card">
        <div className="row between">
          <h2>Daftar Tagihan</h2>
          <input
            placeholder="Cari faktur atau proyek..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="row">
          {[
            ['semua', 'Semua'],
            ['belum_lunas', 'Belum Lunas'],
            ['verifikasi_bukti', 'Verifikasi'],
            ['jatuh_tempo', 'Jatuh Tempo'],
            ['lunas', 'Lunas'],
          ].map(([value, label]) => (
            <button
              key={value}
              className={`btn ghost ${filter === value ? 'on' : ''}`}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        {invoices.error && <p className="err">{invoices.error}</p>}

        {!invoices.data ? (
          <p className="muted">Memuat tagihan...</p>
        ) : rows.length === 0 ? (
          <p className="muted">Tidak ada tagihan yang sesuai.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              className="invoice-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginTop: 16,
              }}
            >
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                  <th style={{ padding: 10 }}>Nomor Faktur</th>
                  {studio && <th style={{ padding: 10 }}>Klien</th>}
                  <th style={{ padding: 10 }}>Proyek</th>
                  <th style={{ padding: 10 }}>Jatuh Tempo</th>
                  <th style={{ padding: 10 }}>Nominal</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((item) => (
                  <tr
                    key={item.id_tagihan}
                    style={{ borderBottom: '1px solid #eee' }}
                  >
                    <td style={{ padding: 10 }}>
                      <b>{item.nomor_faktur}</b>
                      <div className="muted">{item.keterangan}</div>
                    </td>

                    {studio && (
                      <td style={{ padding: 10 }}>{item.nama_klien}</td>
                    )}

                    <td style={{ padding: 10 }}>{item.nama_proyek}</td>
                    <td style={{ padding: 10 }}>
                      {date(item.tanggal_jatuh_tempo)}
                    </td>
                    <td style={{ padding: 10 }}>{rupiah(item.nominal)}</td>
                    <td style={{ padding: 10 }}>
                      <Pill v={item.status} />
                    </td>
                    <td style={{ padding: 10 }}>
                      <div className="row">
                        {admin && ['belum_lunas', 'jatuh_tempo'].includes(item.status) && (
                          <button
                            className="btn ghost"
                            disabled={loading}
                            onClick={() => sendReminder(item.id_tagihan)}
                          >
                            Kirim Pengingat
                          </button>
                        )}
                        <button
                          className={
                            (admin && item.status === 'verifikasi_bukti') ||
                            (!studio && ['belum_lunas', 'jatuh_tempo'].includes(item.status))
                              ? 'btn'
                              : 'btn ghost'
                          }
                          onClick={() => {
                            setSelectedInvoice(item.id_tagihan);
                            setMessage('');
                            setError('');
                          }}
                        >
                          {admin && item.status === 'verifikasi_bukti'
                            ? 'Konfirmasi Lunas'
                            : !studio && ['belum_lunas', 'jatuh_tempo'].includes(item.status)
                              ? 'Unggah Bukti'
                              : 'Detail'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedInvoice && (
        <section className="card">
          <div className="row between">
            <h2>Detail Pembayaran</h2>
            <button
              className="btn ghost"
              onClick={() => setSelectedInvoice(null)}
            >
              Tutup
            </button>
          </div>

          {detail.error && <p className="err">{detail.error}</p>}

          {!detail.data ? (
            <p className="muted">Memuat detail tagihan...</p>
          ) : (
            <>
              <p>
                <b>Faktur: </b>{detail.data.nomor_faktur}
              </p>
              <p>
                <b>Proyek: </b>{detail.data.nama_proyek}
              </p>
              <p>
                <b>Nominal: </b>{rupiah(detail.data.nominal)}
              </p>
              <p>
                <b>Status: </b><Pill v={detail.data.status} />
              </p>

              {admin && detail.data.status !== 'lunas' && (
                <button
                  className="btn"
                  disabled={loading}
                  onClick={() => sendReminder(detail.data.id_tagihan)}
                >
                  {loading ? 'Mengirim...' : 'Kirim Pengingat Tagihan'}
                </button>
              )}

              <h3>Riwayat Bukti Pembayaran</h3>

              {(detail.data.pembayaran || []).length === 0 ? (
                <p className="muted">Belum ada bukti pembayaran.</p>
              ) : (
                (detail.data.pembayaran || []).map((payment) => (
                  <div
                    className="item"
                    key={payment.id_pembayaran}
                  >
                    <div className="grow">
                      <b>{payment.nama_berkas}</b>
                      <p className="muted">
                        {date(payment.tanggal_bayar)} ·{' '}
                        {rupiah(payment.nominal_bayar)}
                      </p>
                      <Pill v={payment.status_verifikasi} />

                      {payment.catatan_verifikasi && (
                        <p className="muted">
                          Catatan: {payment.catatan_verifikasi}
                        </p>
                      )}
                    </div>

                    {admin && (
                      <div className="row">
                        <button
                          className="btn ghost"
                          onClick={() => openProof(payment.id_pembayaran)}
                        >
                          Lihat Bukti
                        </button>

                        {payment.status_verifikasi === 'menunggu' && (
                          <>
                            <button
                              className="btn"
                              disabled={loading}
                              onClick={() =>
                                verifyPayment(payment.id_pembayaran, 'disetujui')
                              }
                            >
                              Setujui
                            </button>
                            <button
                              className="btn ghost"
                              disabled={loading}
                              onClick={() =>
                                verifyPayment(payment.id_pembayaran, 'ditolak')
                              }
                            >
                              Tolak
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}

              {!studio &&
                !['lunas', 'verifikasi_bukti'].includes(detail.data.status) && (
                  <form key={detail.data.id_tagihan} onSubmit={uploadProof} style={{ marginTop: 16 }}>
                    <h3>Konfirmasi Pembayaran</h3>

                    <div
                      style={{
                        background: '#f2f2f5',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: 14,
                      }}
                    >
                      <span className="muted" style={{ display: 'block', fontSize: 12 }}>
                        Rekening Tujuan Transfer
                      </span>
                      <b>Bank BCA · 5420-8812-90</b>
                      <div className="muted" style={{ fontSize: 12 }}>
                        a.n. PT Karsa Studio Indonesia
                      </div>
                    </div>

                    <label>
                      Tanggal Pembayaran
                      <input
                        type="date"
                        name="tanggal_bayar"
                        required
                        defaultValue={new Date().toISOString().slice(0, 10)}
                      />
                    </label>

                    <label>
                      Nominal Pembayaran
                      <input
                        type="number"
                        name="nominal_bayar"
                        min="1"
                        required
                        defaultValue={Number(detail.data.nominal)}
                      />
                    </label>

                    <label>
                      Unggah Foto / PDF Bukti Transfer (Maks. 10 MB: PNG, JPG, JPEG, PDF)
                      <input
                        type="file"
                        name="berkas"
                        accept=".png,.jpg,.jpeg,.pdf"
                        required
                      />
                    </label>

                    <button className="btn" disabled={loading}>
                      {loading ? 'Mengirim...' : 'Kirim Bukti Pembayaran'}
                    </button>
                  </form>
                )}
            </>
          )}

          {message && (
            <div
              style={{
                marginTop: 16,
                padding: '12px 16px',
                backgroundColor: '#dcfce7',
                color: '#166534',
                border: '1px solid #86efac',
                borderRadius: 8,
                fontWeight: 600,
              }}
            >
              ✓ {message}
            </div>
          )}
          {error && <p className="err">{error}</p>}
        </section>
      )}

      {showModal && admin && (
        <Modal
          title="Buat Tagihan Baru"
          fields={[
            {
              n: 'id_proyek',
              l: 'Proyek',
              o: (projects.data || []).map((p) => [
                String(p.id_proyek),
                p.nama_proyek,
              ]),
              r: true,
            },
            { n: 'nomor_faktur', l: 'Nomor Faktur', r: true },
            { n: 'keterangan', l: 'Keterangan', t: 'area', r: true },
            {
              n: 'nominal',
              l: 'Nominal (Rp)',
              t: 'number',
              r: true,
              num: true,
            },
            { n: 'tanggal_terbit', l: 'Tanggal Terbit', t: 'date' },
            {
              n: 'tanggal_jatuh_tempo',
              l: 'Tanggal Jatuh Tempo',
              t: 'date',
              r: true,
            },
          ]}
          onSave={createInvoice}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}
