/**
 * API SKU — Status & Lokasi SKU/Barcode
 *
 * GET /api/sku/[kode]
 */

import { NextRequest, NextResponse } from "next/server";
import { readMaster, readMonitoring } from "@/lib/lark/sheets";

export async function GET(
  _req: NextRequest,
  { params }: { params: { kode: string } }
) {
  try {
    const kode = decodeURIComponent(params.kode || "").trim();
    if (!kode) {
      return NextResponse.json({ error: "Kode SKU atau barcode wajib diisi" }, { status: 400 });
    }

    const [monitoring, master] = await Promise.all([readMonitoring(), readMaster()]);
    const q = kode.toLowerCase();

    // Cari di MasterIN (cocok barcode atau SKU)
    const masterMatches = master.filter(
      (m) => m.barcode.toLowerCase() === q || m.sku.toLowerCase() === q
    );

    // Cari di DB_Monitoring (cocok barcode atau SKU)
    const monitoringMatches = monitoring.filter(
      (r) =>
        (r.sku && r.sku.toLowerCase() === q) ||
        (r.barcode && r.barcode.toLowerCase() === q)
    );

    // Jika ada lebih dari 1 item berbeda di MasterIN (atau monitoring), kumpulkan per SKU unik
    const skuMap = new Map<
      string,
      {
        sku: string;
        barcode: string;
        name: string;
        department: string;
        inMaster: boolean;
      }
    >();

    for (const m of masterMatches) {
      const key = m.sku || m.barcode;
      if (!skuMap.has(key)) {
        skuMap.set(key, {
          sku: m.sku,
          barcode: m.barcode,
          name: m.name,
          department: m.department,
          inMaster: true,
        });
      }
    }

    for (const r of monitoringMatches) {
      const key = r.sku || r.barcode;
      if (!skuMap.has(key)) {
        skuMap.set(key, {
          sku: r.sku,
          barcode: r.barcode,
          name: r.name,
          department: r.department,
          inMaster: false,
        });
      }
    }

    // Jika tidak ketemu persis, coba pencarian nama/partial dari MasterIN
    if (skuMap.size === 0) {
      const partialMaster = master
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.sku.toLowerCase().includes(q) ||
            m.barcode.toLowerCase().includes(q)
        )
        .slice(0, 10);

      for (const m of partialMaster) {
        const key = m.sku || m.barcode;
        if (!skuMap.has(key)) {
          skuMap.set(key, {
            sku: m.sku,
            barcode: m.barcode,
            name: m.name,
            department: m.department,
            inMaster: true,
          });
        }
      }
    }

    // Hitung status dan lokasi untuk setiap SKU yang ditemukan
    const results = Array.from(skuMap.values()).map((item) => {
      const locations = monitoring
        .filter(
          (r) =>
            (item.sku && r.sku === item.sku) ||
            (item.barcode && r.barcode === item.barcode)
        )
        .map((r) => {
          const isPending = !r.zone || !r.row || !r.binloc;
          return {
            rowIndex: r.rowIndex,
            isPending,
            lokasi: isPending
              ? r.zone
                ? `Zone ${r.zone} (Pending)`
                : "Belum Ada Binloc"
              : `${r.zone}-${r.row}-${r.binloc}`,
            zone: r.zone,
            row: r.row,
            binloc: r.binloc,
            qtyPcs: r.qtyPcs,
            sisi: isPending ? "-" : Number(r.binloc) % 2 === 0 ? "Genap" : "Ganjil",
          };
        });

      const placedLocations = locations.filter((l) => !l.isPending);
      let status = "Tanpa binloc";
      if (placedLocations.length === 1) {
        status = `Di binloc ${placedLocations[0].lokasi}`;
      } else if (placedLocations.length > 1) {
        status = `Di ${placedLocations.length} binloc`;
      } else if (locations.length > 0) {
        status = "Pending Putaway";
      }

      return {
        ...item,
        status,
        statusType:
          locations.length === 0
            ? "unassigned"
            : placedLocations.length > 1
            ? "multiple"
            : placedLocations.length === 1
            ? "single"
            : "unassigned",
        locations,
      };
    });

    return NextResponse.json({
      query: kode,
      found: results.length > 0,
      results,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}

