import React, { useEffect, useState } from 'react';
import { useData, send, act, time, Status } from '../components/ui.jsx';

export function Chat({ id, user }) {
  const q = useData(`/projects/${id}/discussions`);
  const [text, setText] = useState('');
  useEffect(() => { const t = setInterval(q.load, 8000); return () => clearInterval(t); }, [q.load]);
  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (await act(() => send(`/projects/${id}/discussions`, 'POST', { isi: text }))) { setText(''); q.load(); }
  }
  return (
    <>
      <div className="chat">
        <Status q={q} empty="Belum ada pesan. Mulai diskusi di bawah." />
        {q.data?.map((m) => (
          <div key={m.id_pesan} className={`msg ${m.id_pengirim === user.id_pengguna ? 'mine' : ''}`}>
            <div className="row between"><b>{m.nama_pengirim}{m.role_pengirim === 'klien' && ' (Klien)'}</b><span className="muted">{time(m.dibuat_pada)}</span></div>
            {m.isi}
          </div>
        ))}
      </div>
      <form className="row" onSubmit={submit}>
        <input className="grow" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Tulis balasan atau catatan revisi…" aria-label="Pesan" />
        <button className="btn">Kirim</button>
      </form>
    </>
  );
}
