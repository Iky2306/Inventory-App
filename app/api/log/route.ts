import { NextResponse } from "next/server";
import { readLogs } from "@/lib/lark/sheets";

export async function GET() {
  try {
    const configured = Boolean(process.env.LARK_SHEET_ID_LOG);
    const data = await readLogs();
    return NextResponse.json({
      configured,
      total: data.length,
      data,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat log" },
      { status: 500 }
    );
  }
}

