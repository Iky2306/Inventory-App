# Hak Akses (Role)

| Fitur | Admin | User |
|---|---|---|
| Login, Dashboard, Data Stok, Cari SKU, Layout | Ya | Ya |
| Isi / Replace binloc | Ya | Ya |
| Pindah SKU | Ya | Ya |
| Ubah qty | Ya | Ya |
| Kosongkan binloc | Ya | Ya |
| Lihat Log Aktivitas | Ya | Ya (hanya miliknya sendiri) |
| Import massal (Excel/CSV) | Ya | Tidak |
| Export laporan | Ya | Tidak |
| Kelola user (tambah, nonaktifkan, reset password) | Ya | Tidak |
| Lihat semua Log | Ya | Tidak |

Pengecekan role dilakukan di **dua tempat**: menu disembunyikan di frontend, dan **ditolak ulang di backend** (yang ini wajib).
