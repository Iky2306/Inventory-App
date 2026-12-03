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

    // Pisahkan item ber-binloc lengkap vs item Pending (Row/Bin Loc belum diisi)
    const filledLocations = new Set<string>();
    for (const row of data) {
      if (row.zone && row.row && row.binloc && row.sku) {
        filledLocations.add(`${row.zone}-${row.row}-${row.binloc}`);
      }
    }

    const seenEmptyLocations = new Set<string>();
    const cleanData = data.filter((row) => {
      const isPending = !row.zone || !row.row || !row.binloc;
      if (isPending) {
        return Boolean(row.sku || row.barcode);
      }
      const loc = `${row.zone}-${row.row}-${row.binloc}`;
      if (row.sku) return true;
      if (filledLocations.has(loc)) return false;
      if (seenEmptyLocations.has(loc)) return false;
      seenEmptyLocations.add(loc);
      return true;
    });

    // Deteksi duplikat (Lokasi + SKU) pada baris terisi yang sudah memiliki binloc lengkap
    const keyCounts = new Map<string, number>();
    for (const row of cleanData) {
      if (!row.sku || !row.zone || !row.row || !row.binloc) continue;
      const k = `${row.zone}-${row.row}-${row.binloc} (${row.sku})`;
      keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    }
    const duplicates = Array.from(keyCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([key]) => key);

    // Tambahkan status & sisi (dihitung, tidak disimpan)
    const enriched = cleanData
      .map((row) => {
        const isPending = !row.zone || !row.row || !row.binloc;
        return {
          ...row,
          lokasi: isPending
            ? row.zone
              ? `Zone ${row.zone} (Pending)`
              : "Belum Ada Binloc"
            : `${row.zone}-${row.row}-${row.binloc}`,
          status: isPending
            ? ("Belum Ada Binloc" as const)
            : row.sku
            ? ("Terisi" as const)
            : ("Kosong" as const),
          sisi: isPending
            ? ("-" as const)
            : Number(row.binloc) % 2 === 0
            ? ("Genap" as const)
            : ("Ganjil" as const),
        };
      })
      .sort(
        (a, b) =>
          (a.status === "Belum Ada Binloc" ? 1 : 0) -
            (b.status === "Belum Ada Binloc" ? 1 : 0) ||
          Number(a.zone || 0) - Number(b.zone || 0) ||
          Number(a.row || 0) - Number(b.row || 0) ||
          Number(a.binloc || 0) - Number(b.binloc || 0) ||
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
