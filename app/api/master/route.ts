/**
 * API MasterIN — Pencarian & Autofill Produk
 *
 * GET /api/master?q=...
 */

import { NextRequest, NextResponse } from "next/server";
import { readMaster } from "@/lib/lark/sheets";

export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const limitParam = Number(req.nextUrl.searchParams.get("limit") || "30");
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 30;

    const master = await readMaster();

    if (!q) {
      return NextResponse.json({
        data: master.slice(0, limit),
        total: master.length,
      });
    }

    // Prioritaskan kecocokan persis (barcode atau SKU), lalu substring
    const exactMatches = master.filter(
      (item) =>
        item.barcode.toLowerCase() === q || item.sku.toLowerCase() === q
    );

    const partialMatches = master.filter(
      (item) =>
        item.barcode.toLowerCase() !== q &&
        item.sku.toLowerCase() !== q &&
        (item.barcode.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.subcategory.toLowerCase().includes(q))
    );

    const combined = [...exactMatches, ...partialMatches];

    return NextResponse.json({
      exactCount: exactMatches.length,
      total: combined.length,
      data: combined.slice(0, limit),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}

