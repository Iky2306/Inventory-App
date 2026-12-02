/**
 * Service Operasi Inti Stok & Binloc
 *
 * Menjalankan seluruh aturan bisnis di backend:
 * - Isi / Replace binloc (termasuk tambah baris baru jika binloc belum ada)
 * - Pindah SKU (tulis tujuan dulu baru kosongkan asal)
 * - Ubah Qty
 * - Kosongkan binloc
 * - Perlindungan edit bersamaan (re-read sebelum tulis)
 */

import {
  appendLog,
  appendMonitoringRow,
  BinlocRow,
  clearMonitoringRow,
  getGanjilGenap,
  readMonitoring,
  writeMonitoringRow,
} from "@/lib/lark/sheets";
import { CACHE_KEYS, invalidateCache } from "@/lib/lark/cache";

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

function formatLokasi(zone: string, row: string, binloc: string) {
  return `${zone.trim()}-${row.trim()}-${binloc.trim()}`;
}

function nowIsoJakarta() {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" });
}

async function readFreshMonitoring(): Promise<BinlocRow[]> {
  invalidateCache(CACHE_KEYS.MONITORING);
  return readMonitoring();
}

function findByLokasi(
  rows: BinlocRow[],
  zone: string,
  row: string,
  binloc: string
): BinlocRow | undefined {
  const z = zone.trim();
  const r = row.trim();
  const b = binloc.trim();
  return rows.find((item) => item.zone === z && item.row === r && item.binloc === b);
}

// ====================================
// 1. ISI / REPLACE BINLOC
// ====================================

export interface IsiBinlocInput {
  zone: string;
  row: string;
  binloc: string;
  barcode: string;
  sku: string;
  name: string;
  department: string;
  qtyPcs: string;
  konfirmasi?: boolean;
  expectedSku?: string;
  username?: string;
}

export async function isiBinloc(input: IsiBinlocInput) {
  const rows = await readFreshMonitoring();
  const existing = findByLokasi(rows, input.zone, input.row, input.binloc);
  const lokasi = formatLokasi(input.zone, input.row, input.binloc);
  const actor = input.username || "system";
  const ganjilGenap = getGanjilGenap(input.binloc);

  // Kasus 1: Baris binloc belum ada -> buat baris baru
  if (!existing) {
    await appendMonitoringRow({
      zone: input.zone.trim(),
      row: input.row.trim(),
      binloc: input.binloc.trim(),
      ganjilGenap,
      barcode: input.barcode.trim(),
      sku: input.sku.trim(),
      name: input.name.trim(),
      department: input.department.trim(),
      qtyPcs: input.qtyPcs.trim() || "0",
    });

    await appendLog({
      waktu: nowIsoJakarta(),
      username: actor,
      aksi: "ISI",
      lokasiAsal: lokasi,
      lokasiTujuan: "",
      skuLama: "",
      skuBaru: input.sku.trim(),
      qtyLama: "",
      qtyBaru: input.qtyPcs.trim() || "0",
    });

    return {
      needsConfirmation: false,
      action: "ISI" as const,
      lokasi,
      message: `Berhasil mengisi binloc baru ${lokasi}`,
    };
  }

  // Kasus 2: Baris ada, tapi kosong (SKU kosong)
  if (!existing.sku) {
    if (input.expectedSku !== undefined && input.expectedSku !== "") {
      throw new ConflictError("Data sudah berubah, muat ulang");
    }

    await writeMonitoringRow(existing.rowIndex, {
      ganjilGenap,
      barcode: input.barcode.trim(),
      sku: input.sku.trim(),
      name: input.name.trim(),
      department: input.department.trim(),
      qtyPcs: input.qtyPcs.trim() || "0",
    });

    await appendLog({
      waktu: nowIsoJakarta(),
      username: actor,
      aksi: "ISI",
      lokasiAsal: lokasi,
      lokasiTujuan: "",
      skuLama: "",
      skuBaru: input.sku.trim(),
      qtyLama: "",
      qtyBaru: input.qtyPcs.trim() || "0",
    });

    return {
      needsConfirmation: false,
      action: "ISI" as const,
      lokasi,
      message: `Berhasil mengisi binloc ${lokasi}`,
    };
  }

  // Kasus 3: Baris ada dan sudah berisi SKU
  if (!input.konfirmasi) {
    return {
      needsConfirmation: true,
      lokasi,
      existing: {
        sku: existing.sku,
        name: existing.name,
        barcode: existing.barcode,
        qtyPcs: existing.qtyPcs,
      },
      message: `Binloc ${lokasi} berisi SKU ${existing.sku} (${existing.name}). Ganti dengan SKU ${input.sku}?`,
    };
  }

  // Cek perlindungan edit bersamaan
  if (input.expectedSku !== undefined && input.expectedSku !== existing.sku) {
    throw new ConflictError("Data sudah berubah, muat ulang");
  }

  await writeMonitoringRow(existing.rowIndex, {
    ganjilGenap,
    barcode: input.barcode.trim(),
    sku: input.sku.trim(),
    name: input.name.trim(),
    department: input.department.trim(),
    qtyPcs: input.qtyPcs.trim() || "0",
  });

  await appendLog({
    waktu: nowIsoJakarta(),
    username: actor,
    aksi: "REPLACE",
    lokasiAsal: lokasi,
    lokasiTujuan: "",
    skuLama: existing.sku,
    skuBaru: input.sku.trim(),
    qtyLama: existing.qtyPcs,
    qtyBaru: input.qtyPcs.trim() || "0",
  });

  return {
    needsConfirmation: false,
    action: "REPLACE" as const,
    lokasi,
    message: `Binloc ${lokasi} berhasil diganti ke SKU ${input.sku.trim()}`,
  };
}

// ====================================
// 2. PINDAH SKU (A -> B)
// ====================================

export interface PindahBinlocInput {
  asal: { zone: string; row: string; binloc: string };
  tujuan: { zone: string; row: string; binloc: string };
  konfirmasi?: boolean;
  expectedAsalSku?: string;
  expectedTujuanSku?: string;
  username?: string;
}

export async function pindahBinloc(input: PindahBinlocInput) {
  const lokasiAsal = formatLokasi(input.asal.zone, input.asal.row, input.asal.binloc);
  const lokasiTujuan = formatLokasi(input.tujuan.zone, input.tujuan.row, input.tujuan.binloc);

  if (lokasiAsal === lokasiTujuan) {
    throw new BadRequestError("Lokasi asal dan tujuan tidak boleh sama");
  }

  const rows = await readFreshMonitoring();
  const rowAsal = findByLokasi(rows, input.asal.zone, input.asal.row, input.asal.binloc);
  const rowTujuan = findByLokasi(rows, input.tujuan.zone, input.tujuan.row, input.tujuan.binloc);

  if (!rowAsal || !rowAsal.sku) {
    throw new BadRequestError(`Binloc asal ${lokasiAsal} kosong`);
  }

  if (input.expectedAsalSku !== undefined && input.expectedAsalSku !== rowAsal.sku) {
    throw new ConflictError("Data binloc asal sudah berubah, muat ulang");
  }

  const tujuanTerisi = Boolean(rowTujuan && rowTujuan.sku);

  if (tujuanTerisi && !input.konfirmasi) {
    return {
      needsConfirmation: true,
      lokasiAsal,
      lokasiTujuan,
      existingTujuan: {
        sku: rowTujuan!.sku,
        name: rowTujuan!.name,
        qtyPcs: rowTujuan!.qtyPcs,
      },
      message: `Binloc tujuan ${lokasiTujuan} berisi SKU ${rowTujuan!.sku} (${rowTujuan!.name}). Timpa dengan SKU ${rowAsal.sku}?`,
    };
  }

  if (
    tujuanTerisi &&
    input.expectedTujuanSku !== undefined &&
    input.expectedTujuanSku !== rowTujuan!.sku
  ) {
    throw new ConflictError("Data binloc tujuan sudah berubah, muat ulang");
  }

  // Urutan tulis aman: tulis tujuan dulu, baru kosongkan asal
  const tujuanGanjilGenap = getGanjilGenap(input.tujuan.binloc);
  if (!rowTujuan) {
    await appendMonitoringRow({
      zone: input.tujuan.zone.trim(),
      row: input.tujuan.row.trim(),
      binloc: input.tujuan.binloc.trim(),
      ganjilGenap: tujuanGanjilGenap,
      barcode: rowAsal.barcode,
      sku: rowAsal.sku,
      name: rowAsal.name,
      department: rowAsal.department,
      qtyPcs: rowAsal.qtyPcs,
    });
  } else {
    await writeMonitoringRow(rowTujuan.rowIndex, {
      ganjilGenap: tujuanGanjilGenap,
      barcode: rowAsal.barcode,
      sku: rowAsal.sku,
      name: rowAsal.name,
      department: rowAsal.department,
      qtyPcs: rowAsal.qtyPcs,
    });
  }

  await clearMonitoringRow(rowAsal.rowIndex);

  const actor = input.username || "system";
  await appendLog({
    waktu: nowIsoJakarta(),
    username: actor,
    aksi: tujuanTerisi ? "PINDAH+REPLACE" : "PINDAH",
    lokasiAsal,
    lokasiTujuan,
    skuLama: tujuanTerisi ? rowTujuan!.sku : rowAsal.sku,
    skuBaru: rowAsal.sku,
    qtyLama: tujuanTerisi ? rowTujuan!.qtyPcs : rowAsal.qtyPcs,
    qtyBaru: rowAsal.qtyPcs,
  });

  return {
    needsConfirmation: false,
    action: "PINDAH" as const,
    lokasiAsal,
    lokasiTujuan,
    message: `Berhasil dipindah dari ${lokasiAsal} ke ${lokasiTujuan}`,
  };
}

// ====================================
// 3. UBAH QTY
// ====================================

export async function ubahQty(input: {
  zone: string;
  row: string;
  binloc: string;
  qtyPcs: string;
  expectedQty?: string;
  username?: string;
}) {
  const rows = await readFreshMonitoring();
  const existing = findByLokasi(rows, input.zone, input.row, input.binloc);
  const lokasi = formatLokasi(input.zone, input.row, input.binloc);

  if (!existing || !existing.sku) {
    throw new BadRequestError(`Binloc ${lokasi} kosong atau tidak ditemukan`);
  }

  if (input.expectedQty !== undefined && input.expectedQty !== existing.qtyPcs) {
    throw new ConflictError("Data qty sudah berubah, muat ulang");
  }

  await writeMonitoringRow(existing.rowIndex, {
    ganjilGenap: getGanjilGenap(existing.binloc),
    barcode: existing.barcode,
    sku: existing.sku,
    name: existing.name,
    department: existing.department,
    qtyPcs: input.qtyPcs.trim(),
  });

  await appendLog({
    waktu: nowIsoJakarta(),
    username: input.username || "system",
    aksi: "EDIT",
    lokasiAsal: lokasi,
    lokasiTujuan: "",
    skuLama: existing.sku,
    skuBaru: existing.sku,
    qtyLama: existing.qtyPcs,
    qtyBaru: input.qtyPcs.trim(),
  });

  return {
    lokasi,
    qtyPcs: input.qtyPcs.trim(),
    message: `Qty binloc ${lokasi} diubah menjadi ${input.qtyPcs.trim()}`,
  };
}

// ====================================
// 4. KOSONGKAN BINLOC
// ====================================

export async function kosongkanBinloc(input: {
  zone: string;
  row: string;
  binloc: string;
  expectedSku?: string;
  username?: string;
}) {
  const rows = await readFreshMonitoring();
  const existing = findByLokasi(rows, input.zone, input.row, input.binloc);
  const lokasi = formatLokasi(input.zone, input.row, input.binloc);

  if (!existing || !existing.sku) {
    throw new BadRequestError(`Binloc ${lokasi} sudah kosong`);
  }

  if (input.expectedSku !== undefined && input.expectedSku !== existing.sku) {
    throw new ConflictError("Data binloc sudah berubah, muat ulang");
  }

  await clearMonitoringRow(existing.rowIndex);

  await appendLog({
    waktu: nowIsoJakarta(),
    username: input.username || "system",
    aksi: "KOSONGKAN",
    lokasiAsal: lokasi,
    lokasiTujuan: "",
    skuLama: existing.sku,
    skuBaru: "",
    qtyLama: existing.qtyPcs,
    qtyBaru: "",
  });

  return {
    lokasi,
    message: `Binloc ${lokasi} berhasil dikosongkan`,
  };
}

