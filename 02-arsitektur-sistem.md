# Arsitektur Sistem

```
┌──────────────────────┐
│   Browser (User)     │  Laptop / HP / scanner Android
└──────────┬───────────┘
           │ HTTPS
┌──────────▼───────────────────────────────────────────┐
│                VERCEL (Next.js)                      │
│                                                      │
│  ┌────────────────┐      ┌─────────────────────────┐ │
│  │  FRONTEND      │      │  BACKEND                │ │
│  │  (halaman UI)  │─────▶│  Route Handlers (API)   │ │
│  │  React +       │      │  - Auth & Role          │ │
│  │  Tailwind      │      │  - Business Logic       │ │
│  └────────────────┘      │  - Lark Client + Cache  │ │
│                          └───────────┬─────────────┘ │
└──────────────────────────────────────┼───────────────┘
                                       │ HTTPS (Lark Open API)
                          ┌────────────▼─────────────┐
                          │       LARK SHEETS        │
                          │  DB_Monitoring | MasterIN│
                          │  Users | Log             │
                          └──────────────────────────┘
```

**Prinsip utama:**

1. Browser **tidak pernah** bicara langsung ke Lark. Semua lewat backend Next.js.
2. Kredensial Lark (`App ID`, `App Secret`) hanya ada di server (Environment Variables Vercel).
3. Semua aturan bisnis (replace, pindah, cek role) dijalankan di **backend**, bukan di frontend, supaya tidak bisa dilewati.
