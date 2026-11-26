# Deployment

1. Push kode ke **GitHub**.
2. Import repo ke **Vercel**, deploy otomatis setiap push.
3. Isi Environment Variables di Vercel:

| Variabel | Isi |
|---|---|
| `LARK_BASE_URL` | `https://open.larksuite.com/open-apis` (akun Larksuite) |
| `LARK_APP_ID` | Dari Developer Console |
| `LARK_APP_SECRET` | Dari Developer Console |
| `LARK_SPREADSHEET_TOKEN` | `PEnRsWAlCh1VU9tU7OmjiyWUpyb` |
| `LARK_MASTER_SPREADSHEET_TOKEN` | `VYuisAwXKhIGXOtSA0jj72Npp5e` (`[ENGINE] - MASTER ITEM`, sumber asli `MasterIN`) |
| `LARK_SHEET_ID_MONITORING` | `ouJevM` (tab DB_Monitoring) |
| `LARK_SHEET_ID_MASTER` | `1ed13f` (tab MASTER ITEM) |
| `LARK_SHEET_ID_USERS` | ID tab Users *(buat tab baru, lalu ambil ID-nya)* |
| `LARK_SHEET_ID_LOG` | ID tab Log *(buat tab baru, lalu ambil ID-nya)* |
| `AUTH_SECRET` | String acak panjang |

4. Buat satu akun **admin pertama** langsung di tab Users (password di-hash dengan skrip kecil), lalu sisanya dibuat dari halaman Kelola User.
