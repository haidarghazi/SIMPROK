# API Modul Proyek (UC-04 s.d. UC-10, UC-13)

Semua endpoint memakai `Authorization: Bearer <token>`. **Studio** = admin dan tim. **Pemilik** = klien pemilik proyek.
Respons sukses: `{ success, message?, data }`. Error: `{ success:false, code, message }`.

## Data pilihan untuk form
| Endpoint | Akses |
| --- | --- |
| `GET /api/client-options` | Studio |
| `GET /api/team-members` | Studio |

## Brief (UC-04)
| Endpoint | Akses |
| --- | --- |
| `GET /api/briefs?id_klien=&search=`, `GET /api/briefs/:id` | Studio |
| `POST /api/briefs`, `PUT /api/briefs/:id`, `DELETE /api/briefs/:id` | Studio |

Body: `id_klien*, judul*, jenis_layanan*, kebutuhan*, lingkup*, target, anggaran, deadline (YYYY-MM-DD)`.
Brief yang sudah dipakai proyek tidak bisa dihapus.

## Proyek (UC-05)
| Endpoint | Akses |
| --- | --- |
| `GET /api/projects?status=&search=&id_klien=` | Studio; klien otomatis hanya miliknya |
| `GET /api/projects/:id` (termasuk `progres`, `tim_proyek`) | Studio, Pemilik |
| `POST /api/projects`, `PUT /api/projects/:id` | Studio |
| `PATCH /api/projects/:id/approve` body `{ catatan? }` | Pemilik (status harus `menunggu_persetujuan`) |
| `DELETE /api/projects/:id` (ikut menghapus tugas, diskusi, aset, revisi) | Admin |

Body: `id_klien*, nama_proyek*, id_brief, deskripsi, jenis_layanan, status, tanggal_mulai, tenggat, nilai_kontrak`.
Status: `terjadwal` (awal), `berjalan`, `menunggu_persetujuan`, `selesai`, `dibatalkan`. `disetujui` disediakan untuk UC-12.

## Tugas Tim (UC-06)
| Endpoint | Akses |
| --- | --- |
| `GET /api/projects/:id/tasks`, `POST /api/projects/:id/tasks` | Studio |
| `GET /api/tasks/:id`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id` | Studio |

Body: `judul*, deskripsi, id_anggota, status (terjadwal|berjalan|selesai), tenggat`.

## Diskusi (UC-13)
| Endpoint | Akses |
| --- | --- |
| `GET /api/projects/:id/discussions?topik=&after_id=&limit=` | Studio, Pemilik |
| `POST /api/projects/:id/discussions` body `{ isi*, topik }` | Studio, Pemilik |
| `DELETE /api/discussions/:id` | Pengirim, Admin |

## Aset (UC-07)
| Endpoint | Akses |
| --- | --- |
| `GET /api/projects/:id/assets` | Studio, Pemilik |
| `POST /api/projects/:id/assets` (`multipart/form-data`) | Studio, Pemilik |
| `GET /api/assets/:id/download` | Studio, Pemilik |
| `PATCH /api/assets/:id/status` body `{ status: ditinjau\|diterima\|ditolak }` | Studio |
| `DELETE /api/assets/:id` | Admin; pengunggah selama `ditinjau` |

Field: `berkas*`, `jenis_aset (logo|foto|teks|referensi|lainnya)`, `catatan`.
Format: png, jpg, jpeg, pdf, ai, zip, docx, txt, svg. Maks `MAX_UPLOAD_MB` (100), SVG 10 MB.

## Revisi (UC-08, 09, 10)
| Endpoint | Akses |
| --- | --- |
| `POST /api/projects/:id/revisions` body `{ judul*, deskripsi*, layar_terkait }` | Pemilik |
| `GET /api/projects/:id/revisions?status=` | Studio, Pemilik |
| `GET /api/revisions/:id` (termasuk `riwayat`) | Studio, Pemilik |
| `GET /api/projects/:id/revision-history` | Studio, Pemilik |
| `PATCH /api/revisions/:id/status` body `{ status, tenggat, catatan }` | Studio |

Revisi hanya bisa diajukan saat proyek `berjalan` atau `menunggu_persetujuan`. Urutan status: `baru → dikerjakan → selesai`.
Pengajuan revisi membuat baris di `notifikasi` (`GET /api/notifications`). Pengiriman email/WA adalah bagian UC-18.

## Menjalankan test
`npm test` menjalankan test tanpa database. Untuk test integrasi, isi `TEST_DATABASE_URL` dengan **database khusus test (isinya akan dikosongkan)**.

PowerShell: `$env:TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/simprok_test"; npm test`
