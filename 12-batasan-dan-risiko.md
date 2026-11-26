# Batasan dan Risiko

| Risiko | Dampak | Penanganan |
|---|---|---|
| API Lark lambat dan ada batas request | Halaman terasa lambat | Cache, baca per range, hindari baca ulang berlebihan |
| Edit manual di Lark saat aplikasi dipakai | Data bisa tertimpa | Biasakan semua perubahan lewat aplikasi; cek ulang baris sebelum menulis |
| Tidak ada transaksi di Lark Sheets | Pindah bisa gagal di tengah | Urutan tulis aman + Log + notifikasi error |
| Data terus membesar | Makin lambat | Nyaman sampai beberapa ribu baris; bila perlu pindah ke Supabase (hanya ganti lapisan Lark Client) |
| Vercel gratis | Ada batas eksekusi dan bandwidth | Cukup untuk sistem internal; pantau pemakaian |
| Lupa password | User terkunci | Admin reset password dari menu Kelola User |
