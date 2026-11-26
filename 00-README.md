# Rancangan Sistem Monitoring Binloc & SKU

Sistem web untuk mendata Zone, Row, dan Bin Loc beserta SKU di dalamnya. Data disimpan di **Lark Sheets**, aplikasi di-hosting di **Vercel (gratis)**.

## Daftar Dokumen

| No | Dokumen | Isi |
|---|---|---|
| 1 | [Ringkasan Kebutuhan](01-ringkasan-kebutuhan.md) | Keputusan utama yang sudah disepakati |
| 2 | [Arsitektur Sistem](02-arsitektur-sistem.md) | Diagram alur Browser, Vercel, dan Lark |
| 3 | [Teknologi](03-teknologi.md) | Stack yang dipakai dan alasannya |
| 4 | [Desain Database (Lark Sheets)](04-desain-database-lark-sheets.md) | Struktur tab DB_Monitoring, MasterIN, Users, Log |
| 5 | [Logika Status](05-logika-status-dihitung-tidak-disimpan.md) | Status binloc dan SKU yang dihitung otomatis |
| 6 | [Aturan Bisnis](06-aturan-bisnis-operasi-inti.md) | Isi, replace, pindah, ubah qty, kosongkan |
| 7 | [Hak Akses (Role)](07-hak-akses-role.md) | Perbedaan Admin dan User |
| 8 | [Desain Backend](08-desain-backend.md) | Folder, lapisan, endpoint, cache, keamanan |
| 9 | [Desain Frontend](09-desain-frontend.md) | Navigasi, tata letak, rincian halaman |
| 10 | [Alur Lengkap (Contoh Kasus)](10-alur-lengkap-contoh-kasus.md) | Simulasi replace dan pindah dari awal sampai akhir |
| 11 | [Deployment](11-deployment.md) | GitHub, Vercel, environment variables |
| 12 | [Batasan dan Risiko](12-batasan-dan-risiko.md) | Risiko dan cara penanganannya |
| 13 | [Tahapan Pengerjaan](13-tahapan-pengerjaan.md) | Urutan kerja dari fondasi sampai uji coba |
| 14 | [Hal yang Perlu Dikonfirmasi](14-hal-yang-perlu-dikonfirmasi-sebelum-mulai-coding.md) | Pertanyaan sebelum mulai coding |
| 15 | [Desain Tampilan (UI)](15-desain-tampilan-ui.md) | Tema hijau putih, palet warna, komponen, sketsa halaman |

**Urutan baca yang disarankan:** 1 → 2 → 4 → 6 → 8 → 9, lalu sisanya sebagai pelengkap.
