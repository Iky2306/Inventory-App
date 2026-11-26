# Desain Tampilan (UI): Hijau Putih

Gaya: **bersih, hangat, dan ramah seperti toko**. Dominan putih dengan aksen hijau, sudut membulat, tombol besar, dan mudah dipakai di HP maupun di lapangan.

## 15.1 Prinsip Desain

| Prinsip | Penerapan |
|---|---|
| Bersih | Latar putih dan hijau sangat muda, tidak banyak warna lain |
| Ramah | Sudut membulat, ikon sederhana, bahasa Indonesia yang santai tapi jelas |
| Mudah dibaca | Huruf cukup besar, kontras tinggi, tabel tidak padat |
| Cepat dipakai | Tombol besar (minimal 44px), kolom scan selalu terlihat dan otomatis fokus |
| Konsisten | Hijau = aksi utama dan status terisi, abu = kosong, merah/kuning hanya untuk peringatan |

## 15.2 Palet Warna

| Nama | Kode | Dipakai untuk |
|---|---|---|
| **Hijau utama** | `#15803D` | Tombol utama, menu aktif, judul penting |
| Hijau terang | `#16A34A` | Hover, ikon, grafik |
| Hijau muda | `#DCFCE7` | Latar kartu, baris terpilih, badge Terisi |
| Hijau sangat muda | `#F0FDF4` | Latar halaman |
| **Putih** | `#FFFFFF` | Kartu, sidebar, tabel, form |
| Garis | `#D1E7D8` | Border kartu dan tabel |
| Teks utama | `#1F2937` | Isi teks |
| Teks pudar | `#6B7280` | Keterangan, placeholder |
| Abu kosong | `#F3F4F6` | Binloc Kosong |
| Merah | `#DC2626` | Error, tombol hapus/kosongkan |
| Kuning | `#D97706` | Peringatan replace |

> Catatan kontras: teks putih di atas `#16A34A` kurang jelas untuk huruf kecil. Karena itu **tombol memakai `#15803D`** (lebih gelap), dan `#16A34A` dipakai untuk ikon, grafik, dan hover saja.

### Warna Status

| Status | Tampilan |
|---|---|
| Binloc **Terisi** | Latar hijau muda `#DCFCE7`, teks/border hijau `#15803D` |
| Binloc **Kosong** | Latar abu `#F3F4F6`, border putus-putus abu |
| SKU **Tanpa binloc** | Badge kuning |
| Dipilih / disorot hasil cari | Border hijau tebal `#15803D` + bayangan hijau lembut |

### Konfigurasi Tailwind

```ts
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      brand: {
        50:  "#F0FDF4",
        100: "#DCFCE7",
        500: "#16A34A",
        700: "#15803D",
      },
      line: "#D1E7D8",
      ink:  { DEFAULT: "#1F2937", muted: "#6B7280" },
    },
    borderRadius: { xl: "0.875rem", "2xl": "1.25rem" },
  },
}
```

## 15.3 Huruf dan Ukuran

| Elemen | Pengaturan |
|---|---|
| Font | **Nunito** atau **Poppins** (ramah dan bulat), lewat `next/font` agar cepat dimuat |
| Judul halaman | 24px, tebal |
| Teks isi | 15-16px |
| Tabel | 14px |
| Kolom scan / cari | 18px, tinggi 52px |
| Tombol | Tinggi 44px (HP: 48px), huruf tebal sedang |

## 15.4 Komponen

| Komponen | Gaya |
|---|---|
| **Kartu** | Putih, border `line`, sudut `2xl`, bayangan sangat tipis |
| **Tombol utama** | Latar `brand-700`, teks putih, sudut `xl` |
| **Tombol sekunder** | Putih, border hijau, teks hijau |
| **Tombol bahaya** | Putih, border merah (isi merah saat konfirmasi) |
| **Input** | Putih, border `line`, fokus: ring hijau |
| **Tabel** | Header hijau muda, baris selang-seling putih dan `brand-50`, hover hijau muda |
| **Badge status** | Bentuk pil kecil, warna sesuai status |
| **Dialog konfirmasi replace** | Ikon peringatan kuning, tombol "Ya, ganti" hijau dan "Batal" sekunder |
| **Toast** | Sukses hijau, gagal merah, muncul di kanan atas |
| **Sidebar** | Putih, item aktif berlatar hijau muda dengan garis hijau di kiri |

## 15.5 Sketsa Halaman

### Login

```
┌────────────────────────────────────────────┐
│          (latar hijau sangat muda)         │
│                                            │
│        ┌──────────────────────────┐        │
│        │        [ Logo ]          │        │
│        │   Monitoring Binloc      │        │
│        │   DC2 Argo               │        │
│        │                          │        │
│        │  Username  [___________] │        │
│        │  Password  [___________] │        │
│        │                          │        │
│        │  [      Masuk       ]    │ hijau  │
│        └──────────────────────────┘        │
└────────────────────────────────────────────┘
```

### Dashboard

```
┌────────────────────────────────────────────────────────┐
│ [≡] Monitoring Binloc        [Cari SKU/Barcode]  Rina ▾│  putih, garis hijau di bawah
├───────────┬────────────────────────────────────────────┤
│ ▌Dashboard│ Selamat datang, Rina                       │
│  Data Stok│                                            │
│  Cari SKU │ ┌────────┐┌────────┐┌────────┐┌─────────┐  │
│  Layout   │ │Total   ││Terisi  ││Kosong  ││Okupansi │  │
│  Input    │ │ 1.200  ││  980   ││  220   ││  82%    │  │
│  Pindah   │ └────────┘└────────┘└────────┘└─────────┘  │
│  Log      │                                            │
│           │ Okupansi per Zone        Aktivitas terbaru │
│           │ ████████ Zone 1          • Rina pindah ... │
│           │ ██████   Zone 2          • Budi isi ...    │
└───────────┴────────────────────────────────────────────┘
```

### Layout Gudang (satu Row)

```
Zone 1 · Row 1

 GANJIL (kiri)            GENAP (kanan)
 ┌─────┐┌─────┐┌─────┐    ┌─────┐┌─────┐┌─────┐
 │ 101 ││ 103 ││ 105 │    │ 102 ││ 104 ││ 106 │
 │ ███ ││ ███ ││     │    │ ███ ││     ││ ███ │
 └─────┘└─────┘└─────┘    └─────┘└─────┘└─────┘
 ███ hijau = terisi       kotak abu = kosong
```

### Cari SKU

```
┌──────────────────────────────────────────────┐
│ [ 🔍  Scan atau ketik barcode / SKU  ]  (besar) │
├──────────────────────────────────────────────┤
│ EKONOMI LIQ JERUK NIPIS REF 630G             │
│ SKU 175241861 · DISHWASHING LIQUID           │
│ Status: [Di 2 binloc]                        │
│                                              │
│  1-1-101   Qty 2   [Pindah] [Ubah qty]       │
│  1-3-310   Qty 8   [Pindah] [Ubah qty]       │
└──────────────────────────────────────────────┘
```

## 15.6 Responsif (HP dan Desktop)

| Layar | Perilaku |
|---|---|
| HP | Sidebar jadi menu hamburger, kartu tersusun satu kolom, tabel bisa digeser ke samping atau berubah menjadi daftar kartu |
| Tablet | Sidebar ringkas (ikon saja) |
| Desktop | Sidebar penuh, kartu 4 kolom |

Tombol aksi utama di HP ditaruh di bagian bawah layar agar mudah dijangkau satu tangan.

## 15.7 Grafik

Warna grafik hanya variasi hijau (`#15803D`, `#16A34A`, `#4ADE80`, `#BBF7D0`) dengan abu untuk data pembanding, sehingga tampilan tetap seragam.

## 15.8 Ikon dan Nada Bahasa

- Ikon: **lucide-react**, garis tipis dan bulat, warna hijau atau abu.
- Pesan singkat dan jelas, contoh: "Binloc 1-1-101 masih berisi SKU 175241861. Ganti dengan SKU baru?", "Berhasil dipindah ke 1-3-310".
- Kondisi kosong diberi ilustrasi sederhana dan kalimat ramah, contoh: "Belum ada data, yuk isi binloc pertama".
