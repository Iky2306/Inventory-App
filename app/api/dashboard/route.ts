/**
 * API Dashboard — Ringkasan Data
 *
 * GET /api/dashboard
 */

import { NextRequest, NextResponse } from "next/server";
import { readLogs, readMaster, readMonitoring } from "@/lib/lark/sheets";
import { CACHE_KEYS, invalidateCache } from "@/lib/lark/cache";

export async function GET(req: NextRequest) {
  try {
    if (req.nextUrl.searchParams.get("refresh") === "1") {
      invalidateCache(CACHE_KEYS.MONITORING);
    }

    const [monitoring, master, logs] = await Promise.all([
      readMonitoring(),
      process.env.LARK_SHEET_ID_MASTER ? readMaster() : Promise.resolve([]),
      process.env.LARK_SHEET_ID_LOG ? readLogs() : Promise.resolve([]),
    ]);

    const totalBinloc = monitoring.length;
    const terisi = monitoring.filter((r) => r.sku).length;
    const kosong = totalBinloc - terisi;
    const okupansi = totalBinloc > 0 ? Math.round((terisi / totalBinloc) * 100) : 0;

    // SKU unik yang ada di binloc
    const skuSet = new Set(monitoring.filter((r) => r.sku).map((r) => r.sku));
    const totalSkuUnik = skuSet.size;

    // SKU di MasterIN yang belum ada di DB_Monitoring
    const masterSkuSet = new Set(master.filter((m) => m.sku).map((m) => m.sku));
    let skuTanpaBinloc = 0;
    for (const sku of Array.from(masterSkuSet)) {
      if (!skuSet.has(sku)) skuTanpaBinloc++;
    }

    // Okupansi per Zone & per Zone-Row
    const zoneMap = new Map<
      string,
      { total: number; terisi: number; rows: Set<string> }
    >();
    const rowMap = new Map<
      string,
      { zone: string; row: string; total: number; terisi: number }
    >();

    for (const row of monitoring) {
      const z = row.zone;
      if (!zoneMap.has(z)) {
        zoneMap.set(z, { total: 0, terisi: 0, rows: new Set() });
      }
      const zEntry = zoneMap.get(z)!;
      zEntry.total++;
      zEntry.rows.add(row.row);
      if (row.sku) zEntry.terisi++;

      const zrKey = `${row.zone}-${row.row}`;
      if (!rowMap.has(zrKey)) {
        rowMap.set(zrKey, { zone: row.zone, row: row.row, total: 0, terisi: 0 });
      }
      const rEntry = rowMap.get(zrKey)!;
      rEntry.total++;
      if (row.sku) rEntry.terisi++;
    }

    const okupansiPerZone = Array.from(zoneMap.entries())
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([zone, data]) => ({
        zoneId: zone,
        label: `Zone ${zone}`,
        rowCount: data.rows.size,
        total: data.total,
        terisi: data.terisi,
        kosong: data.total - data.terisi,
        persen: data.total > 0 ? Math.round((data.terisi / data.total) * 100) : 0,
      }));

    const okupansiPerRow = Array.from(rowMap.values())
      .sort((a, b) => Number(a.zone) - Number(b.zone) || Number(a.row) - Number(b.row))
      .map((data) => ({
        zoneId: data.zone,
        rowId: data.row,
        label: `Z${data.zone}·R${data.row}`,
        total: data.total,
        terisi: data.terisi,
        kosong: data.total - data.terisi,
        persen: data.total > 0 ? Math.round((data.terisi / data.total) * 100) : 0,
      }));

    return NextResponse.json({
      totalZone: zoneMap.size,
      totalRow: rowMap.size,
      totalBinloc,
      terisi,
      kosong,
      okupansi,
      totalSkuUnik,
      totalMasterSku: masterSkuSet.size,
      skuTanpaBinloc,
      okupansiPerZone,
      okupansiPerRow,
      recentLogs: logs.slice(0, 5),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}
