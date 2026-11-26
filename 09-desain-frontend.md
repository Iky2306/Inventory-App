# Desain Frontend

> Tema warna, huruf, komponen, dan sketsa halaman ada di [15-desain-tampilan-ui.md](15-desain-tampilan-ui.md): **hijau dan putih**.

## 9.1 Alur Navigasi

```
/login ──(berhasil)──▶ /dashboard
                          │
        ┌──────────┬──────┴───┬───────────┬──────────┐
        ▼          ▼          ▼           ▼          ▼
     /stok      /cari     /layout-gudang /input    /pindah
                                                      
        Menu Admin saja: /log (semua), /admin/users, /admin/import
```

## 9.2 Tata Letak Umum

```
┌─────────────────────────────────────────────────────┐
│ Logo        [Cari cepat SKU/Barcode...]   User ▾    │
├───────────┬─────────────────────────────────────────┤
│ Dashboard │                                         │
│ Data Stok │            Konten Halaman               │
│ Cari SKU  │                                         │
│ Layout    │                                         │
│ Input     │                                         │
│ Pindah    │                                         │
│ Log       │                                         │
│ ───────── │                                         │
│ Admin:    │                                         │
│  Users    │                                         │
│  Import   │                                         │
└───────────┴─────────────────────────────────────────┘
```

Di HP, sidebar berubah menjadi menu hamburger agar nyaman dipakai di lapangan.

## 9.3 Rincian Halaman

### 1) Login
- Form username dan password, pesan error jelas bila salah.
- Setelah berhasil, masuk ke Dashboard.

### 2) Dashboard
- Kartu ringkasan: **Total binloc**, **Terisi**, **Kosong**, **% okupansi**, **Total SKU unik**, **SKU tanpa binloc**.
- Grafik batang okupansi per Zone (dan per Row bila dipilih).
- Tabel kecil: aktivitas terbaru dari Log.

### 3) Data Stok
- Tabel seluruh binloc: Zone, Row, Bin Loc, Barcode, SKU, Name, SubCategory, Qty, **Status**.
- Filter: Zone, Row, **Sisi (Ganjil/Genap)**, SubCategory, Status (Kosong/Terisi).
- Pencarian teks, sort per kolom, pagination.
- Tombol aksi per baris: **Ganti isi**, **Pindah**, **Ubah qty**, **Kosongkan**.

### 4) Cari SKU / Barcode
- Satu kolom input (bisa langsung dari scanner).
- Hasil: nama barang, **status SKU**, dan daftar semua binloc tempat SKU berada beserta qty.
- Jika tidak ketemu di binloc, tampil **"Tanpa binloc"** dan tombol "Taruh di binloc".

### 5) Layout / Peta Gudang
- Grid visual per Zone lalu Row, tiap kotak = satu binloc.
- Satu kotak = satu pallet. Tidak ada pengelompokan level, cukup urut nomor per Row.
- Binloc dikelompokkan per sisi: **kolom Ganjil** (kiri) dan **kolom Genap** (kanan), diurutkan menurut nomor, sehingga tampilannya mirip posisi rak sebenarnya.
- Warna: **hijau** terisi, **abu-abu** kosong.
- Klik kotak: panel detail (SKU, nama, qty) beserta tombol aksi.
- Pencarian SKU akan menyorot (highlight) kotak lokasinya.

### 6) Input / Isi Binloc
- Ketik Zone, Row, dan nomor Bin Loc (input bebas, bukan hanya pilih dari yang sudah ada). Jika kombinasi tersebut sudah ada di sheet, data lamanya ditampilkan.
- Ketik/scan Barcode atau SKU, lalu **Name dan SubCategory terisi otomatis** dari MasterIN.
- Isi Qty, lalu Simpan.
- Bila binloc sudah terisi, muncul dialog konfirmasi replace.

### 7) Pindah SKU
- Pilih asal (atau scan SKU untuk memilih salah satu lokasinya), pilih tujuan.
- Pratinjau: "SKU X dari **1-1-101** ke **1-2-205**".
- Jika tujuan terisi, muncul konfirmasi replace.

### 8) Log Aktivitas
- Tabel riwayat dengan filter tanggal, user, aksi.
- User biasa hanya melihat miliknya, admin melihat semua.

### 9) Admin: Kelola User
- Daftar user, tambah user, ubah role, aktif/nonaktif, reset password.

### 10) Admin: Import / Export
- Import Excel/CSV massal (dengan pratinjau dan validasi sebelum disimpan).
- Export data stok atau log ke Excel.

## 9.4 Komponen Pakai Ulang

`DataTable`, `FilterBar`, `StatusBadge`, `BinlocPicker` (dropdown berantai Zone, Row, Bin Loc), `SkuSearchInput`, `ConfirmDialog`, `StatCard`, `OccupancyChart`, `WarehouseGrid`.

## 9.5 Pengalaman Pengguna

- Notifikasi (toast) sukses atau gagal tiap aksi.
- Indikator loading karena Lark kadang lambat.
- Tombol "Muat ulang data" manual.
- Input otomatis fokus ke kolom scan agar operator bisa scan beruntun.
