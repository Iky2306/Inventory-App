# Hal yang Perlu Dikonfirmasi Sebelum Mulai Coding

## Sudah terjawab

| No | Pertanyaan | Jawaban |
|---|---|---|
| 1 | Struktur tab MasterIN | Header baris 1, dipakai `product_barcode` (F), `internal_reference` (G), `product_name` (H), `subcategory` (E) — **dikonfirmasi dari screenshot** |
| 2a | Arti nomor binloc | Satu Bin Loc = satu pallet di sebuah Row (contoh `101`), tanpa makna level. Ganjil/genap menunjukkan sisi rak |
| 2b | Daftar binloc | Sheet awalnya kosong, binloc dibuat otomatis oleh aplikasi saat user pertama kali input |
| 3 | Satu binloc = satu SKU | Ya, satu pallet diisi satu SKU, dan bisa di-replace kapan saja |
| 4 | Jenis akun Lark | **Larksuite** (`https://open.larksuite.com/open-apis`), domain `tokomama.jp.larksuite.com` |
| 5 | Custom App | **Sudah dibuat** |
| 6 | Spreadsheet Token | `PEnRsWAlCh1VU9tU7OmjiyWUpyb` |
| 7 | Sheet ID DB_Monitoring | `ouJevM` |
| 8 | Header DB_Monitoring | Baris 1 kosong, header di baris 2, data mulai baris 3 |

## Masih perlu dicek

1. ~~**Sheet ID tab MasterIN**~~: ✅ `lxNVi3`
2. **Tab Users dan Log**: perlu dibuat tab baru di spreadsheet yang sama, lalu ambil sheet ID-nya.
3. **Izin Custom App**: scope Sheets (baca dan tulis) sudah aktif, dan app sudah ditambahkan sebagai kolaborator dengan akses edit pada file `[DC2 ARGO] INVENTORY MONITORING`.
4. **App ID dan App Secret**: simpan di Environment Variables Vercel (jangan dibagikan lewat chat).
