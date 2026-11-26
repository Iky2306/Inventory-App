# Desain Database (Lark Sheets)

Satu file spreadsheet, empat tab.

## 4.1 Tab `DB_Monitoring` (tetap 8 kolom)

| Kolom | Isi | Contoh |
|---|---|---|
| A: Zone | Nomor zona | `1` |
| B: Row | Nomor row | `1` |
| C: Bin Loc | Kode binloc | `101` |
| D: Barcode | Barcode barang | `8998866611718` |
| E: Sku | Kode SKU | `175241861` |
| F: Name | Nama barang | `EKONOMI LIQ JERUK NIPIS REF 630G` |
| G: SubCategory | Subkategori | `DISHWASHING LIQUID` |
| H: Qty Pcs | Jumlah (catatan) | `2` |

**Posisi data:** Baris 1 kosong. **Header di baris 2**, data mulai **baris 3**. Range baca: `DB_Monitoring!A3:H` (lewati baris 1 dan 2).

**Aturan penting:**

- **Satu baris = satu binloc.** Baris dibuat otomatis oleh aplikasi saat user pertama kali mengisi data ke binloc tersebut (kolom A sampai H ditulis sekaligus). Jika binloc sudah ada, yang berubah hanya kolom D sampai H.
- **Kunci lokasi** = `Zone-Row-BinLoc`, contoh `1-1-101`. Kunci ini yang dipakai aplikasi untuk menemukan baris.
- **Satu Bin Loc = satu pallet** pada sebuah Row. Nomor seperti `101` hanyalah penanda posisi pallet di Row tersebut (tidak mengandung arti level atau kode lain). Karena itu kunci unik harus memakai kombinasi Zone + Row + Bin Loc.
- **Bin Loc dibuat oleh aplikasi** saat pertama kali user mengisi data ke lokasi baru. User mengetik Zone, Row, dan nomor Bin Loc di form input; aplikasi menambahkan baris baru jika kombinasi tersebut belum ada. Penomoran mengikuti sisi rak: **ganjil** (101, 103, 105, ...) di satu sisi dan **genap** (102, 104, 106, ...) di sisi seberangnya.
- Awalnya sheet **kosong** (tidak perlu diisi manual terlebih dahulu). Baris akan bertambah seiring user memasukkan data.
- Aplikasi membaca Bin Loc sebagai **angka untuk pengurutan** dan **sisi (ganjil/genap) dihitung dari angkanya**, jadi tidak perlu kolom tambahan.
- Jika ada kunci `Zone-Row-BinLoc` yang dobel di sheet, aplikasi menampilkan peringatan ke Admin agar diperbaiki.
- Kolom **Barcode, Sku, dan Bin Loc diformat Text** agar tidak berubah jadi notasi ilmiah atau kehilangan angka nol di depan.
- Binloc kosong = baris belum ada, atau kolom D sampai H kosong.

## 4.2 Tab `MasterIN` (master SKU, hanya dibaca)

Dipakai untuk autofill saat input dan untuk menentukan status **"SKU tanpa binloc"**. Aplikasi **tidak menulis** ke tab ini.

Header ada di **baris 1**, data mulai **baris 2**. Kolom yang dipakai aplikasi:

| Kolom MasterIN | Posisi | Dipakai untuk kolom DB_Monitoring | Keterangan |
|---|---|---|---|
| `subcategory` | **kolom E** | **SubCategory** | Terisi otomatis |
| `product_barcode` | **kolom F** | **Barcode** | Kunci pencarian saat scan |
| `internal_reference` | **kolom G** | **Sku** | Kunci pencarian saat ketik SKU |
| `product_name` | **kolom H** | **Name** | Terisi otomatis |

Kolom lain (division, department, category, harga, uom, pajak, dst.) **diabaikan**. Aplikasi hanya membaca range `E:H` supaya ringan.

**Catatan penanganan data:**

- Barcode dan SKU dibaca sebagai **teks** dan di-`trim` (hapus spasi) sebelum dibandingkan, agar `135` dan `"135 "` tidak dianggap berbeda.
- Ada produk yang barcode-nya sama dengan SKU-nya (contoh `135`, `127`). Pencarian tetap aman karena mengecek barcode **dan** SKU.
- Jika satu barcode atau SKU cocok dengan **lebih dari satu baris**, aplikasi menampilkan daftar pilihan, bukan memilih sendiri.
- Jika tidak ditemukan, user diberi pesan "tidak ada di MasterIN" dan Admin dapat mengisi manual (dicatat di Log).
- Nama produk dibawa apa adanya dari MasterIN (termasuk awalan seperti `(B2B)`).
- MasterIN di-cache 10 sampai 30 menit di server dan pencariannya dilakukan di memori, jadi scan beruntun tidak membebani API Lark.

## 4.3 Tab `Users` (baru)

| Kolom | Isi |
|---|---|
| username | Unik, huruf kecil |
| password_hash | Hasil bcrypt, **bukan** password asli |
| nama | Nama tampilan |
| role | `admin` atau `user` |
| aktif | `TRUE` atau `FALSE` |

## 4.4 Tab `Log` (baru)

Karena baris DB_Monitoring selalu ditimpa, Log adalah satu-satunya jejak riwayat.

| Kolom | Isi |
|---|---|
| waktu | Timestamp |
| username | Siapa yang melakukan |
| aksi | `ISI`, `REPLACE`, `PINDAH`, `EDIT`, `KOSONGKAN`, `IMPORT` |
| lokasi_asal | Contoh `1-1-101` |
| lokasi_tujuan | Contoh `1-2-205` (untuk pindah) |
| sku_lama | SKU sebelum perubahan |
| sku_baru | SKU setelah perubahan |
| qty_lama | Qty sebelum |
| qty_baru | Qty sesudah |
