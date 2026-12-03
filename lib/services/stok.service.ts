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
  writeFullMonitoringRow,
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

function findRowsByLokasi(
  rows: BinlocRow[],
  zone: string,
  row: string,
  binloc: string
): BinlocRow[] {
  const z = zone.trim();
  const r = row.trim();
  const b = binloc.trim();
  return rows.filter((item) => item.zone === z && item.row === r && item.binloc === b);
}

function findTargetFilledRow(
  rows: BinlocRow[],
  zone: string,
  row: string,
  binloc: string,
  sku?: string
): BinlocRow | undefined {
  const filled = findRowsByLokasi(rows, zone, row, binloc).filter((item) => Boolean(item.sku));
  if (sku && sku.trim()) {
    return filled.find((item) => item.sku === sku.trim());
  }
  return filled[0];
}

// ====================================
// 1. ISI / REPLACE / GABUNG BINLOC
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
  mode?: "auto" | "merge" | "replace";
  expectedSku?: string;
  sourceRowIndex?: number;
  username?: string;
}

export async function isiBinloc(input: IsiBinlocInput) {
  const rows = await readFreshMonitoring();
  const actor = input.username || "system";
  const skuTrimmed = input.sku.trim();
  const isPending = !input.row.trim() && !input.binloc.trim();

  // Kasus khusus: Item Pending (belum ada Row & Bin Loc)
  if (isPending) {
    const pendingLocLabel = input.zone.trim()
      ? `Zone ${input.zone.trim()} (Pending)`
      : "Pending";

    if (input.sourceRowIndex) {
      await writeFullMonitoringRow(input.sourceRowIndex, {
        zone: input.zone.trim(),
        row: "",
        binloc: "",
        ganjilGenap: "",
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
    } else {
      await appendMonitoringRow({
        zone: input.zone.trim(),
        row: "",
        binloc: "",
        ganjilGenap: "",
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
    }

    await appendLog({
      waktu: nowIsoJakarta(),
      username: actor,
      aksi: "PENDING",
      lokasiAsal: pendingLocLabel,
      lokasiTujuan: "",
      skuLama: "",
      skuBaru: skuTrimmed,
      qtyLama: "",
      qtyBaru: input.qtyPcs.trim() || "0",
    });

    return {
      needsConfirmation: false,
      action: "PENDING" as const,
      lokasi: pendingLocLabel,
      message: `SKU ${skuTrimmed} disimpan sebagai Pending (Belum Ada Binloc)`,
    };
  }

  const existingRows = findRowsByLokasi(rows, input.zone, input.row, input.binloc);
  const filledRows = existingRows.filter((r) => Boolean(r.sku));
  const emptyRow = existingRows.find((r) => !r.sku);
  const lokasi = formatLokasi(input.zone, input.row, input.binloc);
  const ganjilGenap = getGanjilGenap(input.binloc);
  const mode = input.mode || (input.konfirmasi ? "replace" : "auto");

  // Helper untuk menghapus baris pending asal jika item dipindahkan dari baris pending ke lokasi baru
  const cleanupSourcePending = async () => {
    if (!input.sourceRowIndex) return;
    const src = rows.find((r) => r.rowIndex === input.sourceRowIndex);
    if (src && (!src.zone || !src.row || !src.binloc)) {
      await clearMonitoringRow(input.sourceRowIndex, true);
    }
  };

  // Kasus 1: Lokasi belum terisi SKU apapun
  if (filledRows.length === 0) {
    if (emptyRow) {
      if (input.expectedSku !== undefined && input.expectedSku !== "") {
        throw new ConflictError("Data sudah berubah, muat ulang");
      }
      await writeMonitoringRow(emptyRow.rowIndex, {
        ganjilGenap,
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
      await cleanupSourcePending();
    } else if (input.sourceRowIndex) {
      // Update baris pending secara langsung (in-place)
      await writeFullMonitoringRow(input.sourceRowIndex, {
        zone: input.zone.trim(),
        row: input.row.trim(),
        binloc: input.binloc.trim(),
        ganjilGenap,
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
    } else {
      await appendMonitoringRow({
        zone: input.zone.trim(),
        row: input.row.trim(),
        binloc: input.binloc.trim(),
        ganjilGenap,
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
    }

    await appendLog({
      waktu: nowIsoJakarta(),
      username: actor,
      aksi: "ISI",
      lokasiAsal: lokasi,
      lokasiTujuan: "",
      skuLama: "",
      skuBaru: skuTrimmed,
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

  const sameSkuRow = filledRows.find((r) => r.sku === skuTrimmed);

  // Kasus 2: SKU yang sama sudah ada di binloc ini -> konfirmasi replace
  if (sameSkuRow) {
    if (mode === "auto") {
      return {
        needsConfirmation: true,
        conflictType: "same_sku" as const,
        lokasi,
        existing: {
          sku: sameSkuRow.sku,
          name: sameSkuRow.name,
          barcode: sameSkuRow.barcode,
          qtyPcs: sameSkuRow.qtyPcs,
        },
        message: `SKU ${sameSkuRow.sku} (${sameSkuRow.name}) sudah ada di binloc ${lokasi} dengan Qty ${sameSkuRow.qtyPcs || "0"}. Perbarui datanya?`,
      };
    }

    if (input.expectedSku !== undefined && input.expectedSku !== sameSkuRow.sku) {
      throw new ConflictError("Data sudah berubah, muat ulang");
    }

    await writeMonitoringRow(sameSkuRow.rowIndex, {
      ganjilGenap,
      barcode: input.barcode.trim(),
      sku: skuTrimmed,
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
      skuLama: sameSkuRow.sku,
      skuBaru: skuTrimmed,
      qtyLama: sameSkuRow.qtyPcs,
      qtyBaru: input.qtyPcs.trim() || "0",
    });

    return {
      needsConfirmation: false,
      action: "REPLACE" as const,
      lokasi,
      message: `Data SKU ${skuTrimmed} di binloc ${lokasi} diperbarui`,
    };
  }

  // Kasus 3: Binloc sudah terisi SKU lain -> tawarkan Gabung (Multi-SKU) atau Replace
  if (mode === "auto") {
    const first = filledRows[0];
    const previewNames = filledRows
      .map((r) => `${r.sku} (${r.name})`)
      .slice(0, 2)
      .join(", ");
    const extra = filledRows.length > 2 ? ` +${filledRows.length - 2} lainnya` : "";
    return {
      needsConfirmation: true,
      conflictType: "multi_sku" as const,
      lokasi,
      existing: {
        sku: first.sku,
        name: first.name,
        barcode: first.barcode,
        qtyPcs: first.qtyPcs,
      },
      existingCount: filledRows.length,
      message: `Binloc ${lokasi} sudah berisi ${previewNames}${extra}. Gabung ke pallet ini (Multi-SKU) atau Ganti (Replace)?`,
    };
  }

  if (mode === "merge") {
    if (emptyRow) {
      await writeMonitoringRow(emptyRow.rowIndex, {
        ganjilGenap,
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
      await cleanupSourcePending();
    } else if (input.sourceRowIndex) {
      await writeFullMonitoringRow(input.sourceRowIndex, {
        zone: input.zone.trim(),
        row: input.row.trim(),
        binloc: input.binloc.trim(),
        ganjilGenap,
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
    } else {
      await appendMonitoringRow({
        zone: input.zone.trim(),
        row: input.row.trim(),
        binloc: input.binloc.trim(),
        ganjilGenap,
        barcode: input.barcode.trim(),
        sku: skuTrimmed,
        name: input.name.trim(),
        department: input.department.trim(),
        qtyPcs: input.qtyPcs.trim() || "0",
      });
    }

    await appendLog({
      waktu: nowIsoJakarta(),
      username: actor,
      aksi: "GABUNG",
      lokasiAsal: lokasi,
      lokasiTujuan: "",
      skuLama: filledRows.map((r) => r.sku).join(", "),
      skuBaru: skuTrimmed,
      qtyLama: "",
      qtyBaru: input.qtyPcs.trim() || "0",
    });

    return {
      needsConfirmation: false,
      action: "GABUNG" as const,
      lokasi,
      message: `SKU ${skuTrimmed} digabungkan ke binloc ${lokasi}`,
    };
  }

  // mode === "replace"
  const primary = filledRows[0];
  if (input.expectedSku !== undefined && input.expectedSku !== primary.sku) {
    throw new ConflictError("Data sudah berubah, muat ulang");
  }

  await writeMonitoringRow(primary.rowIndex, {
    ganjilGenap,
    barcode: input.barcode.trim(),
    sku: skuTrimmed,
    name: input.name.trim(),
    department: input.department.trim(),
    qtyPcs: input.qtyPcs.trim() || "0",
  });

  // Kosongkan baris SKU lain di binloc yang sama jika sebelumnya multi-SKU
  for (const extraRow of filledRows.slice(1)) {
    await clearMonitoringRow(extraRow.rowIndex);
  }
  await cleanupSourcePending();

  await appendLog({
    waktu: nowIsoJakarta(),
    username: actor,
    aksi: "REPLACE",
    lokasiAsal: lokasi,
    lokasiTujuan: "",
    skuLama: filledRows.map((r) => r.sku).join(", "),
    skuBaru: skuTrimmed,
    qtyLama: primary.qtyPcs,
    qtyBaru: input.qtyPcs.trim() || "0",
  });

  return {
    needsConfirmation: false,
    action: "REPLACE" as const,
    lokasi,
    message: `Binloc ${lokasi} berhasil diganti ke SKU ${skuTrimmed}`,
  };
}

// ====================================
// 2. PINDAH SKU (A -> B)
// ====================================

export interface PindahBinlocInput {
  asal: { zone: string; row: string; binloc: string };
  tujuan: { zone: string; row: string; binloc: string };
  sku?: string;
  konfirmasi?: boolean;
  tujuanMode?: "auto" | "merge" | "replace";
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
  const rowAsal = findTargetFilledRow(
    rows,
    input.asal.zone,
    input.asal.row,
    input.asal.binloc,
    input.sku
  );
  const tujuanRows = findRowsByLokasi(
    rows,
    input.tujuan.zone,
    input.tujuan.row,
    input.tujuan.binloc
  );
  const filledTujuan = tujuanRows.filter((r) => Boolean(r.sku));
  const emptyTujuan = tujuanRows.find((r) => !r.sku);

  if (!rowAsal || !rowAsal.sku) {
    throw new BadRequestError(
      input.sku
        ? `SKU ${input.sku} tidak ditemukan di binloc ${lokasiAsal}`
        : `Binloc asal ${lokasiAsal} kosong`
    );
  }

  if (input.expectedAsalSku !== undefined && input.expectedAsalSku !== rowAsal.sku) {
    throw new ConflictError("Data binloc asal sudah berubah, muat ulang");
  }

  const tujuanTerisi = filledTujuan.length > 0;
  const tujuanMode = input.tujuanMode || (input.konfirmasi ? "replace" : "auto");

  if (tujuanTerisi && tujuanMode === "auto") {
    const firstTujuan = filledTujuan[0];
    return {
      needsConfirmation: true,
      conflictType: "multi_sku" as const,
      lokasiAsal,
      lokasiTujuan,
      existingTujuan: {
        sku: firstTujuan.sku,
        name: firstTujuan.name,
        qtyPcs: firstTujuan.qtyPcs,
      },
      message: `Binloc tujuan ${lokasiTujuan} sudah berisi SKU ${firstTujuan.sku} (${firstTujuan.name}). Gabung ke pallet tujuan (Multi-SKU) atau Timpa (Replace)?`,
    };
  }

  const tujuanGanjilGenap = getGanjilGenap(input.tujuan.binloc);

  // Urutan tulis aman: tulis tujuan dulu, baru kosongkan asal
  if (!tujuanTerisi || tujuanMode === "merge") {
    if (emptyTujuan) {
      await writeMonitoringRow(emptyTujuan.rowIndex, {
        ganjilGenap: tujuanGanjilGenap,
        barcode: rowAsal.barcode,
        sku: rowAsal.sku,
        name: rowAsal.name,
        department: rowAsal.department,
        qtyPcs: rowAsal.qtyPcs,
      });
    } else {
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
    }
  } else {
    // tujuanMode === "replace"
    const primaryTujuan = filledTujuan[0];
    if (
      input.expectedTujuanSku !== undefined &&
      input.expectedTujuanSku !== primaryTujuan.sku
    ) {
      throw new ConflictError("Data binloc tujuan sudah berubah, muat ulang");
    }

    await writeMonitoringRow(primaryTujuan.rowIndex, {
      ganjilGenap: tujuanGanjilGenap,
      barcode: rowAsal.barcode,
      sku: rowAsal.sku,
      name: rowAsal.name,
      department: rowAsal.department,
      qtyPcs: rowAsal.qtyPcs,
    });

    for (const extraRow of filledTujuan.slice(1)) {
      await clearMonitoringRow(extraRow.rowIndex);
    }
  }

  await clearMonitoringRow(rowAsal.rowIndex);

  const actor = input.username || "system";
  const aksi = !tujuanTerisi
    ? "PINDAH"
    : tujuanMode === "merge"
    ? "PINDAH+GABUNG"
    : "PINDAH+REPLACE";

  await appendLog({
    waktu: nowIsoJakarta(),
    username: actor,
    aksi,
    lokasiAsal,
    lokasiTujuan,
    skuLama: tujuanTerisi ? filledTujuan.map((r) => r.sku).join(", ") : rowAsal.sku,
    skuBaru: rowAsal.sku,
    qtyLama: tujuanTerisi ? filledTujuan[0].qtyPcs : rowAsal.qtyPcs,
    qtyBaru: rowAsal.qtyPcs,
  });

  return {
    needsConfirmation: false,
    action: aksi,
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
  rowIndex?: number;
  sku?: string;
  qtyPcs: string;
  expectedQty?: string;
  username?: string;
}) {
  const rows = await readFreshMonitoring();
  const existing = input.rowIndex
    ? rows.find((r) => r.rowIndex === input.rowIndex)
    : findTargetFilledRow(rows, input.zone, input.row, input.binloc, input.sku);
  const lokasi =
    existing && (!existing.zone || !existing.row || !existing.binloc)
      ? existing.zone
        ? `Zone ${existing.zone} (Pending)`
        : "Pending"
      : formatLokasi(input.zone, input.row, input.binloc);

  if (!existing || !existing.sku) {
    throw new BadRequestError(`Binloc ${lokasi} kosong atau tidak ditemukan`);
  }

  if (input.expectedQty !== undefined && input.expectedQty !== existing.qtyPcs) {
    throw new ConflictError("Data qty sudah berubah, muat ulang");
  }

  await writeMonitoringRow(existing.rowIndex, {
    ganjilGenap: existing.binloc ? getGanjilGenap(existing.binloc) : "",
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
    message: `Qty ${existing.sku} di ${lokasi} diubah menjadi ${input.qtyPcs.trim()}`,
  };
}

// ====================================
// 4. KOSONGKAN BINLOC
// ====================================

export async function kosongkanBinloc(input: {
  zone: string;
  row: string;
  binloc: string;
  rowIndex?: number;
  sku?: string;
  expectedSku?: string;
  username?: string;
}) {
  const rows = await readFreshMonitoring();
  const existing = input.rowIndex
    ? rows.find((r) => r.rowIndex === input.rowIndex)
    : findTargetFilledRow(rows, input.zone, input.row, input.binloc, input.sku);
  const isPendingRow = Boolean(
    existing && (!existing.zone || !existing.row || !existing.binloc)
  );
  const lokasi = isPendingRow
    ? existing?.zone
      ? `Zone ${existing.zone} (Pending)`
      : "Pending"
    : formatLokasi(input.zone, input.row, input.binloc);

  if (!existing || !existing.sku) {
    throw new BadRequestError(`Binloc ${lokasi} sudah kosong`);
  }

  if (input.expectedSku !== undefined && input.expectedSku !== existing.sku) {
    throw new ConflictError("Data binloc sudah berubah, muat ulang");
  }

  await clearMonitoringRow(existing.rowIndex, isPendingRow);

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
    message: `SKU ${existing.sku} di ${lokasi} berhasil dikosongkan`,
  };
}

