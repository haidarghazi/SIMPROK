import React, { useState } from 'react';
import { useData, send, act, date, rupiah, code, download, Pill, Bar, Status, Modal } from '../components/ui.jsx';
import { Chat } from './Chat.jsx';

export function ProjectDetail({ id, user, back, go }) {
  const studio = user.role !== 'klien';
  const p = useData(`/projects/${id}`);
  const tasks = useData(studio ? `/projects/${id}/tasks` : null);
  const assets = useData(`/projects/${id}/assets`);
  const members = useData(studio ? '/team-members' : null);
  const [edit, setEdit] = useState(null);
  const [editProject, setEditProject] = useState(false);
  const [approvalNote, setApprovalNote] = useState('');
  const [approving, setApproving] = useState(false);
  const [approvalFeedback, setApprovalFeedback] = useState({ type: '', text: '' });
  if (!p.data) return <Status q={p} />;
  const d = p.data;
  const reload = () => { tasks.load(); p.load(); };
  const taskFields = [
    { n: 'judul', l: 'Judul tahapan', r: true },
    { n: 'id_anggota', l: 'Penanggung jawab', num: true, o: (members.data || []).map((m) => [m.id_anggota, m.nama]) },
    { n: 'status', l: 'Status', r: true, o: [['terjadwal', 'Terjadwal'], ['berjalan', 'Berjalan'], ['selesai', 'Selesai']] },
    { n: 'tenggat', l: 'Tenggat', t: 'date' },
  ];
  const statusOptions = [
    ...(d.status === 'disetujui' ? [['', 'tetap (disetujui)']] : []),
    ...['terjadwal', 'berjalan', 'menunggu_persetujuan', 'selesai', 'dibatalkan'].map((s) => [s, s.replace(/_/g, ' ')]),
  ];
  const projectFields = [
    { n: 'nama_proyek', l: 'Nama proyek', r: true },
    { n: 'status', l: 'Status', r: d.status !== 'disetujui', o: statusOptions },
    { n: 'tenggat', l: 'Tenggat', t: 'date' }, { n: 'nilai_kontrak', l: 'Nilai kontrak (Rp)', t: 'number' },
  ];

  async function handleApproveProject(e) {
    e.preventDefault();
    setApprovalFeedback({ type: '', text: '' });
    setApproving(true);
    try {
      await send(`/projects/${id}/approve`, 'PATCH', {
        catatan: approvalNote.trim() || null,
      });
      setApprovalNote('');
      setApprovalFeedback({
        type: 'success',
        text: 'Hasil akhir proyek berhasil disetujui. Status proyek kini Disetujui.',
      });
      await p.load();
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      setApprovalFeedback({
        type: 'error',
        text: err.message || 'Gagal menyetujui hasil akhir proyek.',
      });
    } finally {
      setApproving(false);
    }
  }
  return (
    <>
      <button className="link" onClick={back}>← Kembali ke daftar proyek</button>
      <div className="row between">
        <div className="row"><span className="chip">{code('PRJ', d.id_proyek)}</span><h1>{d.nama_proyek}</h1><Pill v={d.status} /></div>
        <div className="row">
          {studio && <button className="btn ghost" onClick={() => setEditProject(true)}>Ubah Proyek</button>}
          <button className="btn ghost" onClick={() => go('revisi')}>Lihat Revisi</button>
          <button className="btn" onClick={() => go('aset')}>Unggah Aset Baru</button>
        </div>
      </div>
      <div className="card stats">
        <div><span className="muted">Klien</span><b>{d.nama_instansi || d.nama_klien}</b></div>
        <div><span className="muted">Tenggat Akhir</span><b>{date(d.tenggat)}</b></div>
        <div><span className="muted">Nilai Kontrak</span><b>{rupiah(d.nilai_kontrak)}</b></div>
        <div><div className="row between"><span className="muted">Progres Keseluruhan</span><b>{d.progres}%</b></div><Bar v={d.progres} /></div>
      </div>
      {approvalFeedback.text && (
        <div
          role="status"
          className={approvalFeedback.type === 'error' ? 'card err' : 'card'}
          style={
            approvalFeedback.type === 'success'
              ? { background: '#dcfce7', borderColor: '#86efac', color: '#166534', fontWeight: 600 }
              : { background: '#fef2f2', borderColor: '#fecaca', fontWeight: 600 }
          }
        >
          {approvalFeedback.type === 'success' ? `✓ ${approvalFeedback.text}` : approvalFeedback.text}
        </div>
      )}
      {!studio && d.status === 'menunggu_persetujuan' && (
        <section className="card" style={{ borderColor: '#fed7aa', background: '#fffaf5' }}>
          <div className="row between">
            <div>
              <h2>Persetujuan Hasil Akhir</h2>
              <p className="muted" style={{ margin: '0 0 12px' }}>
                Proyek ini berstatus <b>Menunggu Persetujuan</b>. Tinjau deliverable di bawah lalu setujui hasil akhir atau ajukan revisi.
              </p>
            </div>
            <Pill v={d.status} />
          </div>
          <form onSubmit={handleApproveProject}>
            <label>
              Catatan Persetujuan (opsional)
              <input
                type="text"
                placeholder="Contoh: Desain final sudah sesuai brief dan siap lanjut."
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                disabled={approving}
              />
            </label>
            <div className="row end">
              <button type="button" className="btn ghost" onClick={() => go('revisi')} disabled={approving}>
                Minta Revisi
              </button>
              <button type="submit" className="btn" disabled={approving}>
                {approving ? 'Menyetujui...' : 'Setujui Hasil Akhir'}
              </button>
            </div>
          </form>
        </section>
      )}
      {d.status === 'disetujui' && (
        <div
          className="card"
          style={{ background: '#dcfce7', borderColor: '#86efac', color: '#166534', fontWeight: 600 }}
        >
          ✓ Hasil akhir proyek telah disetujui oleh klien.
        </div>
      )}
      <div className="split">
        <div>
          {studio && (
            <section className="card">
              <div className="row between"><h2>Tahapan Milestone</h2><button className="btn ghost" onClick={() => setEdit({})}>+ Tugas</button></div>
              <Status q={tasks} empty="Belum ada tugas. Tambahkan tahapan pertama." />
              {tasks.data?.map((t, i) => (
                <div className="item" key={t.id_tugas}>
                  <span className={`dot ${t.status}`} />
                  <div className="grow"><b>{i + 1}. {t.judul}</b><span className="muted">{t.status === 'selesai' ? `Selesai ${date(t.selesai_pada)}` : `Target ${date(t.tenggat)}`}, {t.nama_anggota || 'belum ditugaskan'}</span></div>
                  <Pill v={t.status} />
                  <button className="link" onClick={() => setEdit(t)}>Ubah</button>
                  <button className="link" onClick={() => window.confirm('Hapus tugas ini?') && act(async () => { await send(`/tasks/${t.id_tugas}`, 'DELETE'); reload(); })}>Hapus</button>
                </div>
              ))}
            </section>
          )}
          <h2>Aset & Deliverable Terbaru</h2>
          <Status q={assets} empty="Belum ada aset." />
          <div className="cards">
            {assets.data?.slice(0, 4).map((a) => (
              <article className="card" key={a.id_aset}>
                <div className="row between"><h3>{a.nama_berkas}</h3><Pill v={a.status} /></div>
                <p className="muted">{a.ekstensi.toUpperCase()}, diunggah {date(a.dibuat_pada)}</p>
                <button className="btn ghost" onClick={() => act(() => download(a))}>Buka Berkas</button>
              </article>
            ))}
          </div>
        </div>
        <aside>
          <section className="card">
            <h2>Tim Proyek</h2>
            {d.tim_proyek.length === 0 && <p className="muted">Belum ada anggota ditugaskan.</p>}
            {d.tim_proyek.map((m) => <div className="item" key={m.id_anggota}><span className="avatar">{m.nama.slice(0, 2).toUpperCase()}</span><div><b>{m.nama}</b><span className="muted">{m.posisi}</span></div></div>)}
          </section>
          <section className="card"><h2>Diskusi Proyek</h2><Chat id={id} user={user} /></section>
        </aside>
      </div>
      {edit && <Modal title={edit.id_tugas ? 'Ubah tugas' : 'Tugas baru'} fields={taskFields} value={edit} onClose={() => setEdit(null)}
        onSave={async (v) => { await send(edit.id_tugas ? `/tasks/${edit.id_tugas}` : `/projects/${id}/tasks`, edit.id_tugas ? 'PUT' : 'POST', v); reload(); }} />}
      {editProject && <Modal title="Ubah proyek" fields={projectFields} value={d.status === 'disetujui' ? { ...d, status: '' } : d} onClose={() => setEditProject(false)}
        onSave={async (v) => { const payload = { ...v }; if (!payload.status) delete payload.status; await send(`/projects/${id}`, 'PUT', payload); p.load(); }} />}
    </>
  );
}
