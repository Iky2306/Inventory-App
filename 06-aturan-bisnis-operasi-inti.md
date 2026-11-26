# Aturan Bisnis (Operasi Inti)

## 6.1 Isi / Replace Binloc

```
Input: lokasi A (Zone, Row, Bin Loc), SKU, qty
   │
   ├─ Baris A belum ada di sheet?  ── ya ──▶ tambah baris baru (A:H) ──▶ log ISI
   │
   ├─ Baris A ada, kolom SKU kosong?  ── ya ──▶ tulis data ke baris A ──▶ log ISI
   │
   └─ Baris A ada, berisi SKU lain
          │
          ▼
   Tampilkan konfirmasi: "Binloc A berisi SKU xxx. Ganti dengan SKU yyy?"
          │
          ├─ batal ──▶ selesai
          └─ ya ────▶ timpa baris A ──▶ log REPLACE
```

- Qty lama **tidak** menjadi syarat.
- SKU lama otomatis berstatus "Tanpa binloc" (bila tidak ada di binloc lain).

## 6.2 Pindah SKU (A ke B)

```
Input: lokasi asal A, lokasi tujuan B
   │
   ├─ A kosong / tidak ada? ──▶ tolak "Binloc asal kosong"
   ├─ A = B?    ──▶ tolak
   ├─ B tidak ada atau kosong? ── ya ──▶ salin D:H dari A ke B (buat baris baru jika B belum ada) ──▶ kosongkan D:H di A ──▶ log PINDAH
   └─ B terisi
          ▼
   Konfirmasi replace ──▶ ya: timpa B, kosongkan A, log PINDAH + REPLACE
```

**Urutan tulis dibuat aman:** tulis tujuan dulu, baru kosongkan asal. Jika gagal di tengah, data tidak hilang (paling buruk SKU muncul di dua tempat sementara, dan itu masih terlihat serta bisa dibereskan).

## 6.3 Ubah Qty

User dapat mengubah qty binloc (catatan). Dicatat di Log sebagai `EDIT`.

## 6.4 Kosongkan Binloc

Mengosongkan D sampai H pada satu binloc. Dicatat sebagai `KOSONGKAN`.

## 6.5 Perlindungan Edit Bersamaan

Sebelum menulis, backend **membaca ulang baris target** dan membandingkan dengan kondisi yang dilihat user di layar. Jika sudah berubah (misalnya orang lain baru saja mengganti SKU), operasi ditolak dengan pesan "Data sudah berubah, muat ulang". Ini mencegah dua orang saling menimpa tanpa sadar.
