import React, { useState } from 'react';
import { useData, send, act, date, download, Pill, Status } from '../components/ui.jsx';

export function Assets({ id, user }) {
  const q = useData(`/projects/${id}/assets`);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    if (!file) return window.alert('Pilih berkas terlebih dahulu.');
    const data = new FormData(form);
    data.set('berkas', file);
    setBusy(true);
    if (await act(() => send(`/projects/${id}/assets`, 'POST', data))) { form.reset(); setFile(null); q.load(); }
    setBusy(false);
  }
  return (
    <>
      <h1>Unggah Aset Proyek</h1>
      <p className="muted">Kirimkan logo vektor, foto produk, panduan merek, atau dokumen brief untuk tim studio.</p>
      <div className="split even">
        {user.role === 'klien' ? (
        <form className="card" onSubmit={submit}>
          <h2>Formulir Pengiriman Aset</h2>
          <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}>
            <b>{file ? file.name : 'Seret berkas ke sini atau klik untuk memilih'}</b>
            <span className="muted">SVG, PNG, JPG, PDF, AI, ZIP, TXT, DOCX hingga 100 MB</span>
            <input type="file" accept=".svg,.png,.jpg,.jpeg,.pdf,.ai,.zip,.txt,.docx" onChange={(e) => setFile(e.target.files[0])} />
          </label>
          <label>Jenis aset<select name="jenis_aset">{['logo', 'foto', 'teks', 'referensi', 'lainnya'].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label>Catatan untuk Tim Desain<textarea name="catatan" rows="3" /></label>
          <div className="row end"><button className="btn" disabled={busy}>{busy ? 'Mengunggah…' : 'Unggah & Kirim ke Studio'}</button></div>
        </form>
        ) : (
          <section className="card">
            <h2>Pengiriman Aset</h2>
            <p className="muted">Aset dikirim oleh klien. Tim meninjau berkas dan mengubah statusnya pada daftar di samping.</p>
          </section>
        )}
        <section className="card">
          <h2>Riwayat Aset Terkirim</h2>
          <Status q={q} empty="Belum ada aset terkirim." />
          {q.data?.map((a) => (
            <div className="item" key={a.id_aset}>
              <div className="grow">
                <button className="link strong" onClick={() => act(() => download(a))}>{a.nama_berkas}</button>
                <span className="muted">{(Number(a.ukuran_berkas) / 1048576).toFixed(1)} MB, {date(a.dibuat_pada)}</span>
              </div>
              {user.role === 'klien' ? <Pill v={a.status} /> : (
                <select aria-label="Status aset" value={a.status} onChange={(e) => act(async () => { await send(`/assets/${a.id_aset}/status`, 'PATCH', { status: e.target.value }); q.load(); })}>
                  {['ditinjau', 'diterima', 'ditolak'].map((v) => <option key={v}>{v}</option>)}
                </select>
              )}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
