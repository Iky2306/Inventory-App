/**
 * API Test Koneksi Lark
 *
 * Endpoint untuk memverifikasi koneksi ke Lark Sheets berfungsi.
 * GET /api/test-lark
 */

import { NextResponse } from "next/server";
import { getTenantToken, getLarkBaseUrl } from "@/lib/lark/client";
import { readMonitoring, readMaster } from "@/lib/lark/sheets";

export async function GET() {
  const results: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    larkBaseUrl: getLarkBaseUrl(),
  };

  // Test 1: Token
  try {
    const token = await getTenantToken();
    results.token = {
      status: "✅ Berhasil",
      preview: token.substring(0, 10) + "...",
    };
  } catch (error) {
    results.token = {
      status: "❌ Gagal",
      error: error instanceof Error ? error.message : String(error),
    };
    return NextResponse.json(results, { status: 500 });
  }

  // Test 2: Baca DB_Monitoring
  try {
    const data = await readMonitoring();
    results.monitoring = {
      status: "✅ Berhasil",
      totalBaris: data.length,
      contoh: data.slice(0, 3), // tampilkan 3 baris pertama
    };
  } catch (error) {
    results.monitoring = {
      status: "❌ Gagal",
      error: error instanceof Error ? error.message : String(error),
    };
  }

  // Test 3: Baca MasterIN
  if (process.env.LARK_SHEET_ID_MASTER) {
    try {
      const master = await readMaster();
      results.master = {
        status: "✅ Berhasil",
        totalBaris: master.length,
        contoh: master.slice(0, 3),
      };
    } catch (error) {
      results.master = {
        status: "❌ Gagal",
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  const allOk = Object.values(results).every(
    (v) => typeof v !== "object" || !(v as Record<string, unknown>).error
  );

  return NextResponse.json(results, { status: allOk ? 200 : 500 });
}

