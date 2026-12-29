import React, { useState } from 'react';
import { useData, send, act, date, rupiah, code, Pill, Bar, Status, Modal } from '../components/ui.jsx';

const STATUS = ['terjadwal', 'berjalan', 'menunggu_persetujuan', 'selesai', 'dibatalkan'].map((s) => [s, s.replace(/_/g, ' ')]);

export function Projects({ user, open, go }) {
  const studio = user.role !== 'klien';
  const q = useData('/projects');
  const invoices = useData(!studio ? '/invoices' : null);
  const clients = useData(studio ? '/client-options' : null);
  const briefs = useData(studio ? '/briefs' : null);
  const [modal, setModal] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const fields = [
    { n: 'nama_proyek', l: 'Nama proyek', r: true },
    { n: 'id_klien', l: 'Klien', r: true, num: true, o: (clients.data || []).map((c) => [c.id_klien, c.nama_instansi || c.nama_klien]) },
    { n: 'id_brief', l: 'Brief', num: true, o: (briefs.data || []).filter((b) => !b.id_proyek).map((b) => [b.id_brief, `${b.judul} (${b.nama_instansi || b.nama_klien})`]) },
    { n: 'status', l: 'Status', r: true, o: STATUS },
    { n: 'tenggat', l: 'Tenggat', t: 'date' },
    { n: 'nilai_kontrak', l: 'Nilai kontrak (Rp)', t: 'number' },
  ];

  async function handleApprove(project) {
    setFeedback({ type: '', text: '' });
    setApprovingId(project.id_proyek);
    try {
      await send(`/projects/${project.id_proyek}/approve`, 'PATCH', {});
      setFeedback({
        type: 'success',
        text: `Hasil akhir proyek "${project.nama_proyek}" berhasil disetujui.`,
      });
      await q.load();
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menyetujui hasil proyek.' });
    } finally {
      setApprovingId(null);
    }
  }

  const projectList = q.data || [];
  const waitingApproval = projectList.filter((p) => p.status === 'menunggu_persetujuan');
  const activeCount = projectList.filter((p) => ['berjalan', 'menunggu_persetujuan'].includes(p.status)).length;
  const pendingInvoices = (invoices.data || []).filter((inv) => inv.status !== 'lunas');
  const pendingAmount = pendingInvoices.reduce((sum, inv) => sum + Number(inv.nominal || 0), 0);
  const latestInvoice = pendingInvoices[0] || invoices.data?.[0] || null;

  return (
    <>
      <div className="row between">
        <div>
          <h1>{studio ? 'Daftar Proyek' : 'Proyek Saya'}</h1>
          {!studio && (
            <p className="muted">
              Pantau progres pengerjaan, tinjau aset desain, dan setujui hasil akhir proyek Anda.
            </p>
          )}
        </div>
        {studio ? (
          <button className="btn" onClick={() => setModal(true)}>+ Buat Proyek Baru</button>
        ) : (
          <button className="btn" onClick={() => go && go('aset')}>Unggah Aset Referensi</button>
        )}
      </div>

      {!studio && (
        <div className="stats" style={{ marginBottom: 18 }}>
          <section className="card" style={{ marginBottom: 0 }}>
            <span className="muted">Proyek Berjalan</span>
            <h2>{activeCount}</h2>
          </section>
          <section className="card" style={{ marginBottom: 0 }}>
            <span className="muted">Menunggu Persetujuan</span>
            <h2>{waitingApproval.length}</h2>
          </section>
          <section className="card" style={{ marginBottom: 0 }}>
            <span className="muted">Tagihan Menunggu</span>
            <h2>{rupiah(pendingAmount)}</h2>
          </section>
        </div>
      )}

      {feedback.text && (
        <div
          role="status"
          className={feedback.type === 'error' ? 'card err' : 'card'}
          style={
            feedback.type === 'success'
              ? { background: '#dcfce7', borderColor: '#86efac', color: '#166534', fontWeight: 600 }
              : { background: '#fef2f2', borderColor: '#fecaca', fontWeight: 600 }
          }
        >
          {feedback.type === 'success' ? `✓ ${feedback.text}` : feedback.text}
        </div>
      )}

      {!studio && (
        <div className="row between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Daftar Proyek Aktif</h2>
          <span className="muted">Klik proyek berstatus Menunggu Persetujuan untuk meninjau hasil desain</span>
        </div>
      )}

      <Status q={q} empty="Belum ada proyek." />
      <div className="cards">
        {projectList.map((p) => (
          <article className="card" key={p.id_proyek}>
            <div className="row between"><span className="chip">{code('PRJ', p.id_proyek)}</span><Pill v={p.status} /></div>
            <h2>{p.nama_proyek}</h2>
            <p className="muted">{p.nama_instansi || p.nama_klien}, tenggat {date(p.tenggat)}</p>
            <div className="row between"><span>{p.tugas_selesai} dari {p.total_tugas} tahap</span><b>{p.progres}%</b></div>
            <Bar v={p.progres} />
            {studio && <p className="muted">{rupiah(p.nilai_kontrak)}</p>}
            <div className="row end" style={{ marginTop: 12 }}>
              {user.role === 'admin' && (
                <button
                  className="btn ghost"
                  onClick={() => window.confirm('Hapus proyek beserta seluruh datanya?') && act(async () => { await send(`/projects/${p.id_proyek}`, 'DELETE'); q.load(); })}
                >
                  Hapus
                </button>
              )}
              <button
                className={p.status === 'menunggu_persetujuan' ? 'btn' : studio ? 'btn' : 'btn ghost'}
                onClick={() => open(p.id_proyek)}
              >
                {!studio && p.status === 'menunggu_persetujuan' ? 'Tinjau Hasil Desain' : 'Buka Detail'}
              </button>
            </div>
          </article>
        ))}
      </div>

      {!studio && (
        <div className="split even" style={{ marginTop: 8 }}>
          <section className="card">
            <h2>Menunggu Persetujuan Anda</h2>
            {waitingApproval.length === 0 ? (
              <p className="muted">Tidak ada proyek yang menunggu persetujuan saat ini.</p>
            ) : (
              waitingApproval.map((p) => (
                <div className="item" key={p.id_proyek}>
                  <div className="grow">
                    <b>{p.nama_proyek}</b>
                    <span className="muted">
                      {code('PRJ', p.id_proyek)} · Tenggat {date(p.tenggat)} · Progres {p.progres}%
                    </span>
                  </div>
                  <div className="row">
                    <button
                      className="btn ghost"
                      onClick={() => go && go('revisi', p.id_proyek)}
                      disabled={approvingId === p.id_proyek}
                    >
                      Minta Revisi
                    </button>
                    <button
                      className="btn ghost"
                      onClick={() => open(p.id_proyek)}
                      disabled={approvingId === p.id_proyek}
                    >
                      Pratinjau
                    </button>
                    <button
                      className="btn"
                      onClick={() => handleApprove(p)}
                      disabled={approvingId === p.id_proyek}
                    >
                      {approvingId === p.id_proyek ? 'Menyetujui...' : 'Setujui'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="card">
            <div className="row between">
              <h2>Tagihan Terakhir</h2>
              {latestInvoice && <Pill v={latestInvoice.status} />}
            </div>
            {!latestInvoice ? (
              <p className="muted">Belum ada tagihan proyek.</p>
            ) : (
              <>
                <p className="muted" style={{ marginTop: 0 }}>
                  {latestInvoice.nomor_faktur} · {latestInvoice.keterangan}
                </p>
                <h2 style={{ margin: '6px 0' }}>{rupiah(latestInvoice.nominal)}</h2>
                <p className="muted">
                  Jatuh tempo pada {date(latestInvoice.tanggal_jatuh_tempo)}
                </p>
                <button
                  className="btn"
                  style={{ width: '100%', marginTop: 8 }}
                  onClick={() => go && go('billing')}
                >
                  {latestInvoice.status === 'lunas' ? 'Lihat Daftar Tagihan' : 'Unggah Bukti Pembayaran'}
                </button>
              </>
            )}
          </section>
        </div>
      )}

      {modal && <Modal title="Proyek baru" fields={fields} onClose={() => setModal(false)} onSave={async (d) => { await send('/projects', 'POST', d); q.load(); }} />}
    </>
  );
}

export function Briefs() {
  const q = useData('/briefs');
  const clients = useData('/client-options');
  const [edit, setEdit] = useState(null);
  const fields = [
    { n: 'id_klien', l: 'Klien', r: true, num: true, o: (clients.data || []).map((c) => [c.id_klien, c.nama_instansi || c.nama_klien]) },
    { n: 'judul', l: 'Judul', r: true }, { n: 'jenis_layanan', l: 'Jenis layanan', r: true },
    { n: 'kebutuhan', l: 'Kebutuhan', t: 'area', r: true }, { n: 'lingkup', l: 'Lingkup pekerjaan', t: 'area', r: true },
    { n: 'target', l: 'Target', t: 'area' }, { n: 'anggaran', l: 'Anggaran (Rp)', t: 'number' }, { n: 'deadline', l: 'Tenggat', t: 'date' },
  ];
  return (
    <>
      <div className="row between"><h1>Brief Proyek</h1><button className="btn" onClick={() => setEdit({})}>+ Catat Brief</button></div>
      <Status q={q} empty="Belum ada brief." />
      {q.data?.map((b) => (
        <article className="card row between" key={b.id_brief}>
          <div><h2>{b.judul}</h2><p className="muted">{b.nama_instansi || b.nama_klien}, {b.jenis_layanan}, tenggat {date(b.deadline)}</p><p>{b.kebutuhan}</p></div>
          <div className="row">
            <button className="btn ghost" onClick={() => setEdit(b)}>Ubah</button>
            <button className="btn ghost" onClick={() => window.confirm('Hapus brief ini?') && act(async () => { await send(`/briefs/${b.id_brief}`, 'DELETE'); q.load(); })}>Hapus</button>
          </div>
        </article>
      ))}
      {edit && <Modal title={edit.id_brief ? 'Ubah brief' : 'Brief baru'} fields={fields} value={edit} onClose={() => setEdit(null)}
        onSave={async (d) => { await send(edit.id_brief ? `/briefs/${edit.id_brief}` : '/briefs', edit.id_brief ? 'PUT' : 'POST', d); q.load(); }} />}
    </>
  );
}
