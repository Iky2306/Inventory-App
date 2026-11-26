# Logika Status (dihitung, tidak disimpan)

## 5.1 Status Binloc

| Kondisi di baris | Status |
|---|---|
| Kolom SKU kosong | **Kosong** |
| Kolom SKU terisi | **Terisi** |

## 5.2 Status SKU

| Kondisi | Status |
|---|---|
| SKU muncul di 1 binloc | **Di binloc `Z-R-B`** |
| SKU muncul di 2+ binloc | **Di N binloc** (daftar lokasi ditampilkan) |
| SKU ada di MasterIN tapi tidak muncul di DB_Monitoring | **Tanpa binloc** |

Status berubah otomatis begitu isi sheet berubah (karena replace atau pindah), tanpa menulis status apa pun.

```ts
const statusBinloc = (row) => (row.sku ? "Terisi" : "Kosong");

function statusSku(sku, rows) {
  const lokasi = rows.filter(r => r.sku === sku).map(r => `${r.zone}-${r.row}-${r.binloc}`);
  if (lokasi.length === 0) return { status: "Tanpa binloc", lokasi: [] };
  return { status: lokasi.length === 1 ? `Di binloc ${lokasi[0]}` : `Di ${lokasi.length} binloc`, lokasi };
}
```
