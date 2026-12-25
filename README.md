<<<<<<< HEAD
# SIMPROK
=======
# SIMPROK — Saung Digital (`saungdigital.id`)

Implementasi **Modul Auth & Pengguna (UC-01, UC-02, UC-03)** beserta **Halaman Login** sesuai SRS SIMPROK (Kelompok 11 — Ketumbar) dan referensi desain Figma.

## Stack Teknologi (Bab V 5.1)
- **Backend:** Node.js + Express.js (REST API)
- **Database:** PostgreSQL
- **Keamanan & Auth:** `bcrypt` (hash kata sandi) + `JWT` (token sesi) + RBAC middleware
- **Validasi:** `zod`
- **Testing:** Jest + Supertest
- **Frontend:** React + Vite

## Struktur Proyek
```text
simprok/
├── backend/
│   ├── database/
│   │   ├── schema.sql          # Tabel pengguna, admin_owner, anggota_tim, klien
│   │   └── seed.js             # Seed akun demo dengan bcrypt hash
│   ├── src/
│   │   ├── config/             # env & koneksi PostgreSQL
│   │   ├── middleware/         # requireAuth, requireRole, requireClientOwnership
│   │   ├── repositories/       # Query layer PostgreSQL
│   │   ├── services/           # Business logic UC-01, UC-02, UC-03
│   │   ├── controllers/        # HTTP controllers
│   │   ├── routes/             # /api/auth, /api/users, /api/clients
│   │   ├── validators/         # Skema validasi Zod
│   │   ├── app.js
│   │   └── server.js
│   └── tests/                  # UT-01, UT-02, UT-03 + test UC-02 & UC-03
└── frontend/
    └── src/
        ├── components/         # SaungLogo, HeroArtwork, Icons, InfoModal
        ├── pages/              # LoginPage (sesuai Figma) & DashboardShell
        ├── services/api.js     # Wrapper fetch + Bearer token
        ├── App.jsx
        └── index.css
```

## Setup Lokal

### 1. Siapkan Database PostgreSQL
Buat database bernama `simprok`, lalu jalankan skema SQL:
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE simprok;"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d simprok -f "backend/database/schema.sql"
```
Sesuaikan kredensial koneksi pada `backend/.env` (lihat contoh di `backend/.env.example`).

### 2. Install & Jalankan Backend
```powershell
cd backend
npm install
npm run db:seed
npm run dev
```
Server berjalan di `http://localhost:5000`.

### 3. Install & Jalankan Frontend
```powershell
cd frontend
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:5173`.

## Akun Demo (Hasil Seed)
Password untuk seluruh akun demo: **`Password123!`**

| Peran (`role`) | Tab Login | Email | Redirect |
| --- | --- | --- | --- |
| `admin` | Tim Studio / Admin | `admin@saungdigital.id` | `/dasbor-admin` |
| `admin` | Tim Studio / Admin | `mumtaaz@saungdigital.id` | `/dasbor-admin` |
| `tim` | Tim Studio / Admin | `lutfi@saungdigital.id` | `/ruang-kerja-tim` |
| `klien` | Portal Klien | `klien@nusantaracoffee.id` | `/portal-klien` |
| `klien` | Portal Klien | `budi@sinarproperti.co.id` | `/portal-klien` |

## Unit Testing (Jest & Supertest)
```powershell
cd backend
npm test
```
Mencakup skenario SRS Tabel 6:
- **UT-01:** Login dengan email dan kata sandi benar → JWT dibuat & peran terbaca
- **UT-02:** Login dengan kata sandi salah → Ditolak (`401`) dengan pesan kesalahan
- **UT-03:** Klien membuka proyek milik klien lain → Akses ditolak (`403`)
- Ditambah pengujian validasi tab portal, akun nonaktif, `/api/auth/me`, CRUD UC-02, dan CRUD UC-03.

## Kontrak API

### Auth (UC-01)
- `POST /api/auth/login`
  - Body: `{ email, password, portal?: "studio" | "klien", rememberMe?: boolean }`
  - Response `200`: `{ success, message, data: { accessToken, tokenType, expiresIn, redirectTo, user } }`
- `GET /api/auth/me` *(Header: `Authorization: Bearer <token>`)*
- `POST /api/auth/logout` *(Header: `Authorization: Bearer <token>`)*

### Manajemen Pengguna & Hak Akses (UC-02 — khusus `admin`)
- `GET /api/users?role=admin|tim|klien&search=...&status_aktif=true|false`
- `GET /api/users/:id`
- `POST /api/users`
- `PUT /api/users/:id`
- `PATCH /api/users/:id/status` — body `{ status_aktif: boolean }`

### Manajemen Data Klien (UC-03 — khusus `admin`)
- `GET /api/clients?kategori=individu|umkm|korporat|organisasi&search=...`
- `GET /api/clients/:id` — mengembalikan profil + `riwayat_proyek` (otomatis membaca tabel `proyek` bila sudah dibuat oleh modul Proyek)
- `POST /api/clients`
- `PUT /api/clients/:id`

## Panduan Integrasi untuk Modul Tim Lain
Zikra, Fathuddin, Hasbi, dan Ardyanza dapat langsung memakai middleware di `backend/src/middleware/auth.js`:

```js
const { requireAuth, requireRole, requireClientOwnership } = require('../middleware/auth');

// Semua user yang sudah login
router.use(requireAuth);

// Khusus Admin / Owner & Anggota Tim
router.post('/proyek', requireRole('admin', 'tim'), proyekController.create);

// Pembatasan kepemilikan klien (NF-02 & UT-03)
router.get(
  '/proyek/:id',
  requireClientOwnership(async (req) => {
    const proyek = await proyekRepository.findById(req.params.id);
    return proyek ? proyek.id_klien : null;
  }),
  proyekController.detail
);
```

Payload `req.user` yang tersedia setelah `requireAuth`:
```js
{
  id_pengguna: number,
  nama: string,
  email: string,
  role: 'admin' | 'tim' | 'klien',
  id_klien: number | null
}
```
>>>>>>> 6392c63 (feat: add login feature)
