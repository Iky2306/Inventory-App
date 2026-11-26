# Desain Backend

## 8.1 Struktur Folder

```
project/
├─ app/
│  ├─ (auth)/
│  │   └─ login/page.tsx
│  ├─ (app)/                      # semua halaman di sini wajib login
│  │   ├─ layout.tsx              # sidebar + header
│  │   ├─ dashboard/page.tsx
│  │   ├─ stok/page.tsx
│  │   ├─ cari/page.tsx
│  │   ├─ layout-gudang/page.tsx
│  │   ├─ input/page.tsx
│  │   ├─ pindah/page.tsx
│  │   ├─ log/page.tsx
│  │   └─ admin/
│  │       ├─ users/page.tsx
│  │       └─ import/page.tsx
│  └─ api/
│      ├─ auth/[...nextauth]/route.ts
│      ├─ stok/route.ts           # GET semua data
│      ├─ stok/isi/route.ts       # POST isi / replace
│      ├─ stok/pindah/route.ts    # POST pindah
│      ├─ stok/qty/route.ts       # PATCH ubah qty
│      ├─ stok/kosongkan/route.ts # POST kosongkan
│      ├─ sku/[kode]/route.ts     # GET status + lokasi SKU
│      ├─ master/route.ts         # GET autofill dari MasterIN
│      ├─ dashboard/route.ts      # GET ringkasan
│      ├─ log/route.ts            # GET log
│      └─ admin/users/route.ts    # CRUD user (admin)
├─ lib/
│  ├─ lark/
│  │   ├─ client.ts               # token, fetch, retry
│  │   ├─ sheets.ts               # baca/tulis range
│  │   └─ cache.ts                # cache memori
│  ├─ services/
│  │   ├─ stok.service.ts         # aturan isi, replace, pindah
│  │   ├─ user.service.ts
│  │   └─ log.service.ts
│  ├─ auth.ts                     # konfigurasi Auth.js
│  ├─ permissions.ts              # cek role
│  └─ validators.ts               # skema Zod
├─ middleware.ts                  # lindungi halaman
└─ .env.local                     # rahasia (tidak di-commit)
```

## 8.2 Lapisan Backend

```
Route Handler (API)        ← terima request, cek login & role, validasi Zod
      │
      ▼
Service (aturan bisnis)    ← isi, replace, pindah, hitung status
      │
      ▼
Lark Client (sheets.ts)    ← baca/tulis range, cache, retry
      │
      ▼
Lark Sheets API
```

Dipisah supaya jika suatu hari pindah ke Supabase, **hanya lapisan Lark Client yang diganti**.

## 8.3 Daftar Endpoint

| Method | Endpoint | Fungsi | Role |
|---|---|---|---|
| POST | `/api/auth/callback/credentials` | Login | Publik |
| GET | `/api/stok` | Semua data binloc + status | User, Admin |
| POST | `/api/stok/isi` | Isi / replace binloc | User, Admin |
| POST | `/api/stok/pindah` | Pindah SKU | User, Admin |
| PATCH | `/api/stok/qty` | Ubah qty | User, Admin |
| POST | `/api/stok/kosongkan` | Kosongkan binloc | User, Admin |
| GET | `/api/sku/:kode` | Lokasi + status SKU | User, Admin |
| GET | `/api/master?q=` | Autofill nama dari MasterIN | User, Admin |
| GET | `/api/dashboard` | Angka ringkasan dan grafik | User, Admin |
| GET | `/api/log` | Riwayat | User (milik sendiri), Admin (semua) |
| GET/POST/PATCH | `/api/admin/users` | Kelola user | Admin |
| POST | `/api/admin/import` | Import massal | Admin |
| GET | `/api/admin/export` | Export laporan | Admin |

## 8.4 Koneksi ke Lark

1. Buat **Custom App** di Lark Developer Console, aktifkan izin Sheets (baca dan tulis).
2. Tambahkan aplikasi sebagai kolaborator dengan akses edit pada file spreadsheet.
3. Backend meminta `tenant_access_token` (berlaku sekitar 2 jam) dan menyimpannya di cache sampai mendekati kedaluwarsa.
4. Baca data per range (contoh `DB_Monitoring!A3:H5000` — header di baris 2, data mulai baris 3), tulis dengan range spesifik baris yang berubah, atau append baris baru untuk binloc baru.

## 8.5 Cache dan Kecepatan

API Lark relatif lambat dan memiliki batas request, maka:

| Data | Cache | Alasan |
|---|---|---|
| Token Lark | Sampai ±5 menit sebelum kedaluwarsa | Hemat panggilan |
| DB_Monitoring | 30 sampai 60 detik | Dibaca sering |
| MasterIN | 10 sampai 30 menit | Jarang berubah |
| Users | 1 sampai 5 menit | Dipakai saat login |

Setelah ada **operasi tulis**, cache DB_Monitoring langsung dibuang agar data terbaru tampil.

> Catatan Vercel: server bersifat serverless, jadi cache memori bisa hilang antar eksekusi. Itu tidak masalah untuk skala ini, hanya sesekali membaca ulang dari Lark.

## 8.6 Keamanan

- Password di-hash dengan **bcrypt** (tidak pernah disimpan polos).
- Sesi memakai **JWT** di cookie `httpOnly` dan `secure`.
- `middleware.ts` memblokir semua halaman `(app)` bila belum login.
- Batasi percobaan login gagal (misalnya 5 kali lalu tunggu beberapa menit).
- Semua input divalidasi dengan Zod.
- Setiap operasi tulis ke binloc yang belum ada akan **menambahkan baris baru** di DB_Monitoring (Zone, Row, Bin Loc, lalu data SKU).
- `LARK_APP_SECRET` dan `AUTH_SECRET` hanya di Environment Variables Vercel.
- Cek `aktif = TRUE` setiap login, agar user yang dinonaktifkan langsung tidak bisa masuk.
