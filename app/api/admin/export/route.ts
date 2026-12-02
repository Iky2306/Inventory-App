import { NextRequest, NextResponse } from "next/server";
import { readLogs, readMonitoring } from "@/lib/lark/sheets";

function csvCell(val: string) {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET(req: NextRequest) {
  try {
    const type = req.nextUrl.searchParams.get("type") || "stok";

    let lines: string[] = [];
    let filename = "export.csv";

    if (type === "log") {
      const logs = await readLogs();
      lines = [
        ["Waktu", "Username", "Aksi", "Lokasi Asal", "Lokasi Tujuan", "SKU Lama", "SKU Baru", "Qty Lama", "Qty Baru"]
          .map(csvCell)
          .join(","),
        ...logs.map((l) =>
          [
            l.waktu,
            l.username,
            l.aksi,
            l.lokasiAsal,
            l.lokasiTujuan,
            l.skuLama,
            l.skuBaru,
            l.qtyLama,
            l.qtyBaru,
          ]
            .map(csvCell)
            .join(",")
        ),
      ];
      filename = `log-aktivitas-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      const rows = await readMonitoring();
      lines = [
        ["Zone", "Row", "Bin Loc", "Ganjil/Genap", "Barcode", "Sku", "Name", "Department", "Qty Pcs", "Status"]
          .map(csvCell)
          .join(","),
        ...rows.map((r) =>
          [
            r.zone,
            r.row,
            r.binloc,
            r.ganjilGenap,
            r.barcode,
            r.sku,
            r.name,
            r.department,
            r.qtyPcs,
            r.sku ? "Terisi" : "Kosong",
          ]
            .map(csvCell)
            .join(",")
        ),
      ];
      filename = `stok-binloc-${new Date().toISOString().slice(0, 10)}.csv`;
    }

    // UTF-8 BOM agar Excel langsung membaca karakter dengan rapi
    const csv = "\uFEFF" + lines.join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal export data" },
      { status: 500 }
    );
  }
}

