# Ringkasan Kebutuhan

| No | Kebutuhan | Keputusan |
|---|---|---|
| 1 | Hosting | Vercel (paket Hobby, gratis) |
| 2 | Database | Lark Sheets (file `[DC2 ARGO] INVENTORY MONITORING`) |
| 3 | Login | Username + password sendiri |
| 4 | Role | 2 saja: **Admin** dan **User** |
| 5 | Kolom DB_Monitoring | Tetap 8 kolom, **tidak ada kolom baru** |
| 5b | Binloc | Dibuat otomatis saat input pertama (sheet awalnya kosong) |
| 6 | Status | Tidak disimpan, **dihitung otomatis** dari isi sheet |
| 7 | Qty | Hanya catatan, bukan syarat untuk mengganti SKU |
| 8 | Replace | Binloc bisa langsung diisi SKU lain tanpa menunggu qty 0 |
| 9 | Pindah SKU | Data pindah dari binloc A ke B, binloc A dikosongkan |
| 10 | Satu SKU | Boleh berada di lebih dari satu binloc |
