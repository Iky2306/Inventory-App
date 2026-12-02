/**
 * API Stok — Semua data binloc
 *
 * GET /api/stok
 */

import { NextRequest, NextResponse } from "next/server";
import { readMonitoring } from "@/lib/lark/sheets";
import { CACHE_KEYS, invalidateCache } from "@/lib/lark/cache";

export async function GET(req: NextRequest) {
  try {
    if (req.nextUrl.searchParams.get("refresh") === "1") {
      invalidateCache(CACHE_KEYS.MONITORING);
    }

    const data = await readMonitoring();

    // Cek lokasi yang punya minimal 1 baris terisi agar baris kosong sisa tidak jadi "hantu"
    const filledLocations = new Set<string>();
    for (const row of data) {
      if (row.sku) filledLocations.add(`${row.zone}-${row.row}-${row.binloc}`);
    }

    const seenEmptyLocations = new Set<string>();
    const cleanData = data.filter((row) => {
      const loc = `${row.zone}-${row.row}-${row.binloc}`;
      if (row.sku) return true;
      if (filledLocations.has(loc)) return false;
      if (seenEmptyLocations.has(loc)) return false;
      seenEmptyLocations.add(loc);
      return true;
    });

    // Deteksi duplikat (Lokasi + SKU) pada baris terisi
    const keyCounts = new Map<string, number>();
    for (const row of cleanData) {
      if (!row.sku) continue;
      const k = `${row.zone}-${row.row}-${row.binloc} (${row.sku})`;
      keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    }
    const duplicates = Array.from(keyCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([key]) => key);

    // Tambahkan status & sisi (dihitung, tidak disimpan)
    const enriched = cleanData
      .map((row) => ({
        ...row,
        lokasi: `${row.zone}-${row.row}-${row.binloc}`,
        status: row.sku ? ("Terisi" as const) : ("Kosong" as const),
        sisi: Number(row.binloc) % 2 === 0 ? ("Genap" as const) : ("Ganjil" as const),
      }))
      .sort(
        (a, b) =>
          Number(a.zone) - Number(b.zone) ||
          Number(a.row) - Number(b.row) ||
          Number(a.binloc) - Number(b.binloc) ||
          a.sku.localeCompare(b.sku)
      );

    return NextResponse.json({
      data: enriched,
      total: enriched.length,
      duplicates,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}
