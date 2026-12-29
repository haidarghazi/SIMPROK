import React, { useCallback, useEffect, useState } from 'react';
import { request, getStoredToken } from '../services/api.js';

export const send = (path, method, data) =>
  request(`/api${path}`, { method, body: data instanceof FormData ? data : data && JSON.stringify(data) });

export function useData(path) {
  const [state, set] = useState({ data: null, error: '' });
  const load = useCallback(async () => {
    if (!path) return;
    try { set({ data: (await request(`/api${path}`)).data, error: '' }); }
    catch (e) { set((s) => ({ ...s, error: e.message })); }
  }, [path]);
  useEffect(() => { set({ data: null, error: '' }); load(); }, [load]);
  return { ...state, load };
}

export const date = (v) => v ? new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
export const time = (v) => new Date(v).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const rupiah = (v) => v == null ? '-' : `Rp ${Number(v).toLocaleString('id-ID')}`;
export const code = (p, n) => `${p}-${String(n).padStart(3, '0')}`;
export const Pill = ({ v }) => {
  const colors = {
    belum_lunas: 'status-red',
    jatuh_tempo: 'status-red',
    lunas: 'status-green',
    verifikasi_bukti: 'status-orange',
    menunggu: 'status-orange',
    menunggu_persetujuan: 'status-orange',
    disetujui: 'status-green',
    ditolak: 'status-red',
    baru: 'baru',
    dikerjakan: 'dikerjakan',
    selesai: 'selesai',
  };

  return (
    <span className={`pill ${v} ${colors[v] || ''}`}>
      {v.replace(/_/g, ' ')}
    </span>
  );
};
export const Bar = ({ v }) => <div className="bar"><i style={{ width: `${v}%` }} /></div>;
export const Status = ({ q, empty }) =>
  q.error ? <p className="err" role="alert">{q.error}</p>
  : !q.data ? <p className="muted">Memuat…</p>
  : q.data.length === 0 ? <p className="muted">{empty}</p> : null;

export async function act(fn) {
  try { await fn(); return true; } catch (e) { window.alert(e.message); return false; }
}

export async function download(asset) {
  const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/assets/${asset.id_aset}/download`, {
    headers: { Authorization: `Bearer ${getStoredToken()}` },
  });
  if (!res.ok) throw new Error('Berkas gagal diunduh.');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = asset.nama_berkas;
  a.click();
  URL.revokeObjectURL(a.href);
}

// fields: { n: nama, l: label, t: tipe, o: [[nilai, label]], r: wajib, num: angka }
export function Modal({ title, fields, value = {}, onSave, onClose }) {
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    const raw = new FormData(e.target);
    const data = {};
    fields.forEach((f) => {
      const v = String(raw.get(f.n) ?? '').trim();
      data[f.n] = v === '' ? null : f.num || f.t === 'number' ? Number(v) : v;
    });
    try { await onSave(data); onClose(); } catch (err) { setError(err.message); }
  }
  return (
    <div className="overlay">
      <form className="card modal" onSubmit={submit} role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {fields.map((f) => {
          const props = { name: f.n, required: f.r, defaultValue: value[f.n] ?? (f.o && f.r ? f.o[0]?.[0] : '') };
          return (
            <label key={f.n}>{f.l}
              {f.t === 'area' ? <textarea rows="3" {...props} />
                : f.o ? <select {...props}>{!f.r && <option value="">Tidak ada</option>}{f.o.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                : <input type={f.t || 'text'} min={f.t === 'number' ? 0 : undefined} {...props} />}
            </label>
          );
        })}
        {error && <p className="err">{error}</p>}
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Batal</button>
          <button className="btn">Simpan</button>
        </div>
      </form>
    </div>
  );
}
