import React, { useEffect, useState } from 'react';
import { useData, send, date, time, code, Pill, Status, Modal } from '../components/ui.jsx';

const FLOW = [['baru', 'Baru', 'Revisi dikirim oleh klien'], ['dikerjakan', 'Dikerjakan', 'Sedang diproses tim desain'], ['selesai', 'Selesai', 'Siap ditinjau ulang klien']];

export function Revisions({ id, user }) {
  const q = useData(`/projects/${id}/revisions`);
  const [picked, setPicked] = useState(null);
  const [adding, setAdding] = useState(false);
  const [targetStatus, setTargetStatus] = useState('dikerjakan');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const current = q.data?.find((r) => r.id_revisi === picked) || q.data?.[0];
  const detail = useData(current ? `/revisions/${current.id_revisi}` : null);
  const next = current && FLOW[FLOW.findIndex((f) => f[0] === current.status) + 1];

  useEffect(() => {
    if (current) {
      const nextStep = FLOW[FLOW.findIndex((f) => f[0] === current.status) + 1];
      setTargetStatus(nextStep ? nextStep[0] : current.status);
    }
  }, [current?.id_revisi, current?.status]);

  async function applyStatus(status, catatan = '') {
    if (!current) return;
    setFeedback({ type: '', text: '' });
    setUpdating(true);
    try {
      await send(`/revisions/${current.id_revisi}/status`, 'PATCH', {
        status,
        ...(catatan.trim() ? { catatan: catatan.trim() } : {}),
      });
      setStatusNote('');
      setFeedback({
        type: 'success',
        text: `Status revisi berhasil diubah menjadi "${status}".`,
      });
      await q.load();
      await detail.load();
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal memperbarui status revisi.',
      });
    } finally {
      setUpdating(false);
    }
  }

  return (
    <>
      <div className="row between">
        <h1>Detail Revisi <span className="chip">{code('PRJ', id)}</span></h1>
        {user.role === 'klien' && <button className="btn" onClick={() => setAdding(true)}>+ Ajukan Revisi Baru</button>}
      </div>
      <Status q={q} empty="Belum ada revisi pada proyek ini." />
      <div className="row" style={{ marginBottom: 12 }}>
        {q.data?.map((r) => (
          <button
            key={r.id_revisi}
            className={`btn ghost ${r === current ? 'on' : ''}`}
            onClick={() => {
              setPicked(r.id_revisi);
              setFeedback({ type: '', text: '' });
            }}
          >
            {code('REV', r.nomor_revisi)}
          </button>
        ))}
      </div>
      {current && (
        <>
          <article className="card">
            <div className="row between">
              <div className="row">
                <span className="chip">{code('REV', current.nomor_revisi)}</span>
                <span className="muted">Diajukan {time(current.dibuat_pada)}</span>
              </div>
              <Pill v={current.status} />
            </div>
            <h2>{current.judul}</h2>
            <p className="prose">{current.deskripsi}</p>
            <div className="stats">
              <div><span className="muted">Pemohon</span><b>{current.nama_pemohon}</b></div>
              <div><span className="muted">Layar Terkait</span><b>{current.layar_terkait || '-'}</b></div>
              <div><span className="muted">Tenggat Revisi</span><b>{date(current.tenggat)}</b></div>
            </div>
            {user.role === 'klien' && (
              <div className="row between" style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #eee' }}>
                <span className="muted">Perlu menambahkan catatan atau permintaan revisi tambahan pada proyek ini?</span>
                <button className="btn ghost" onClick={() => setAdding(true)}>+ Ajukan Revisi Baru</button>
              </div>
            )}
          </article>
          <section className="card">
            <h2>Alur Status Revisi</h2>
            <div className="flow">
              {FLOW.map(([k, l, s], i) => (
                <div key={k} className={k === current.status ? 'on' : ''}>
                  <b>{i + 1}. {l}</b>
                  <span className="muted">{s}</span>
                </div>
              ))}
            </div>

            {feedback.text && (
              <div
                role="alert"
                style={{
                  marginBottom: 12,
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontWeight: 600,
                  background: feedback.type === 'success' ? '#dcfce7' : '#fef2f2',
                  color: feedback.type === 'success' ? '#166534' : '#991b1b',
                  border: `1px solid ${feedback.type === 'success' ? '#86efac' : '#fecaca'}`,
                }}
              >
                {feedback.type === 'success' ? `✓ ${feedback.text}` : feedback.text}
              </div>
            )}

            {user.role !== 'klien' && (
              <div style={{ paddingTop: 12, borderTop: '1px solid #eee' }}>
                <div className="row between" style={{ alignItems: 'flex-end' }}>
                  <form
                    className="row"
                    style={{ flex: 1, alignItems: 'flex-end' }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyStatus(targetStatus, statusNote);
                    }}
                  >
                    <label style={{ marginBottom: 0, minWidth: 160 }}>
                      Status Tujuan
                      <select
                        aria-label="Status tujuan revisi"
                        value={targetStatus}
                        onChange={(e) => setTargetStatus(e.target.value)}
                        disabled={updating}
                      >
                        {FLOW.map(([k, l]) => (
                          <option key={k} value={k}>{l}</option>
                        ))}
                      </select>
                    </label>
                    <label style={{ marginBottom: 0, flex: 1, minWidth: 180 }}>
                      Catatan Progres (opsional)
                      <input
                        type="text"
                        placeholder="Catatan perubahan status..."
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        disabled={updating}
                      />
                    </label>
                    <button type="submit" className="btn ghost" disabled={updating}>
                      Ubah Status
                    </button>
                  </form>
                  {next && (
                    <button
                      type="button"
                      className="btn"
                      disabled={updating}
                      onClick={() => applyStatus(next[0], statusNote)}
                    >
                      Tandai {next[1]}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
          <section className="card">
            <h2>Riwayat Revisi</h2>
            {detail.data?.riwayat.map((h) => (
              <div className="item" key={h.id_riwayat}>
                <Pill v={h.status_baru} />
                <div className="grow">
                  <b>{h.nama_pengubah || 'Sistem'}</b>
                  <span className="muted">
                    {h.status_lama ? `${h.status_lama} → ${h.status_baru}` : `Status awal: ${h.status_baru}`}
                    {h.catatan ? ` · ${h.catatan}` : ''}
                  </span>
                </div>
                <span className="muted">{time(h.dibuat_pada)}</span>
              </div>
            ))}
          </section>
        </>
      )}
      {adding && <Modal title="Ajukan revisi" onClose={() => setAdding(false)}
        fields={[{ n: 'judul', l: 'Judul', r: true }, { n: 'deskripsi', l: 'Deskripsi', t: 'area', r: true }, { n: 'layar_terkait', l: 'Layar terkait' }]}
        onSave={async (d) => {
          const r = await send(`/projects/${id}/revisions`, 'POST', d);
          setPicked(r.data.id_revisi);
          setFeedback({ type: 'success', text: 'Revisi baru berhasil diajukan ke tim studio.' });
          await q.load();
          window.dispatchEvent(new Event('notifications-updated'));
        }} />}
    </>
  );
}
