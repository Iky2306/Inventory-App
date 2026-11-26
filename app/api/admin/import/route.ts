import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isiBinloc } from "@/lib/services/stok.service";

const importSchema = z.object({
  rows: z
    .array(
      z.object({
        zone: z.string().trim().min(1),
        row: z.string().trim().min(1),
        binloc: z.string().trim().min(1),
        barcode: z.string().trim().optional().default(""),
        sku: z.string().trim().min(1),
        name: z.string().trim().min(1),
        subCategory: z.string().trim().optional().default(""),
        qtyPcs: z.string().trim().optional().default("0"),
      })
    )
    .min(1, "Minimal 1 baris data")
    .max(200, "Maksimal 200 baris per import"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Format import tidak valid" },
        { status: 400 }
      );
    }

    let successCount = 0;
    const errors: Array<{ lokasi: string; error: string }> = [];

    for (const item of parsed.data.rows) {
      try {
        await isiBinloc({
          ...item,
          konfirmasi: true,
          username: "import-admin",
        });
        successCount++;
      } catch (err) {
        errors.push({
          lokasi: `${item.zone}-${item.row}-${item.binloc}`,
          error: err instanceof Error ? err.message : "Gagal",
        });
      }
    }

    return NextResponse.json({
      successCount,
      errorCount: errors.length,
      errors,
      message: `Import selesai: ${successCount} berhasil, ${errors.length} gagal`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memproses import" },
      { status: 500 }
    );
  }
}

