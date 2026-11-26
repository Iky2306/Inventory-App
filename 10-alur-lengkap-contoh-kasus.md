# Alur Lengkap (Contoh Kasus)

## Kasus A: Replace SKU di binloc yang masih berisi

1. User buka **Input**, pilih `1-1-101`, scan SKU baru `175999999`, qty `10`.
2. Frontend kirim `POST /api/stok/isi`.
3. Backend cek sesi dan role, validasi input.
4. Backend baca baris `1-1-101`, ternyata berisi SKU `175241861`.
5. Backend balas "butuh konfirmasi".
6. User klik **Ya, ganti**; request dikirim ulang dengan `konfirmasi: true`.
7. Backend baca ulang baris (cek belum berubah), timpa D sampai H, tulis Log `REPLACE`, buang cache.
8. Hasil: binloc 1-1-101 berisi SKU baru; SKU lama otomatis berstatus **Tanpa binloc**.

## Kasus B: Pindah SKU

1. User buka **Pindah**, pilih asal `1-1-101` dan tujuan `1-3-310` (kosong).
2. Backend tulis data ke tujuan, lalu kosongkan asal, lalu tulis Log `PINDAH`.
3. Hasil: `1-1-101` Kosong, `1-3-310` Terisi, SKU kini berstatus **Di binloc 1-3-310**.
