"use client";

import React, { useState } from "react";
import { Download, Upload, Loader2, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

interface ImportRow {
  zone: string;
  row: string;
  binloc: string;
  barcode: string;
  sku: string;
  name: string;
  department: string;
  qtyPcs: string;
}

export default function AdminImportExportPage() {
  const [previewRows, setPreviewRows] = useState<ImportRow[]>([]);
  const [importing, setImporting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      toast.error("File CSV minimal berisi header dan 1 baris data");
      return;
    }

    // Parse CSV sederhana (mendukung pemisah koma atau titik koma)
    const delimiter = lines[0].includes(";") ? ";" : ",";
    const parsed: ImportRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i]
        .split(delimiter)
        .map((c) => c.replace(/^"|"$/g, "").trim());
      if (cols.length < 6) continue;
      parsed.push({
        zone: cols[0] || "",
        row: cols[1] || "",
        binloc: cols[2] || "",
        barcode: cols[4] || "",
        sku: cols[5] || "",
        name: cols[6] || "",
        department: cols[7] || "",
        qtyPcs: cols[8] || "0",
      });
    }

    setPreviewRows(parsed);
    toast.success(`${parsed.length} baris siap dipratinjau`);
  };

  const handleImport = async () => {
    if (previewRows.length === 0) return;
    try {
      setImporting(true);
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: previewRows }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal import");
      toast.success(json.message);
      setPreviewRows([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Admin: Import / Export</h2>
        <p className="text-sm text-ink-muted">
          Unduh laporan CSV (Excel) atau import massal data binloc
        </p>
      </div>

      {/* Export */}
      <div className="card space-y-4">
        <h3 className="font-bold text-ink flex items-center gap-2">
          <Download className="h-4 w-4 text-brand-700" />
          Export Laporan (CSV / Excel)
        </h3>

        <div className="flex flex-wrap gap-3">
          <a href="/api/admin/export?type=stok" className="btn-primary gap-2">
            <FileSpreadsheet className="h-4 w-4" />
            Download Data Stok
          </a>
          <a href="/api/admin/export?type=log" className="btn-secondary gap-2">
            <FileSpreadsheet className="h-4 w-4" />
            Download Log Aktivitas
          </a>
        </div>
      </div>

      {/* Import */}
      <div className="card space-y-4">
        <h3 className="font-bold text-ink flex items-center gap-2">
          <Upload className="h-4 w-4 text-brand-700" />
          Import Massal CSV ke DB_Monitoring
        </h3>

        <p className="text-xs text-ink-muted">
          Format kolom CSV (urutan A–I, kolom Ganjil/Genap diisi otomatis):{" "}
          <code>Zone, Row, Bin Loc, Ganjil/Genap, Barcode, Sku, Name, Department, Qty Pcs</code>
        </p>

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="block w-full text-sm text-ink-muted file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-brand-100 file:text-brand-700 hover:file:bg-brand-100/80"
        />

        {previewRows.length > 0 && (
          <div className="space-y-3">
            <div className="overflow-x-auto max-h-64 border border-line rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-brand-100 text-brand-700 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Lokasi</th>
                    <th className="px-3 py-2">Barcode</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Nama</th>
                    <th className="px-3 py-2">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.slice(0, 50).map((r, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="px-3 py-1.5 font-semibold">
                        {r.zone}-{r.row}-{r.binloc}
                      </td>
                      <td className="px-3 py-1.5 font-mono">{r.barcode}</td>
                      <td className="px-3 py-1.5 font-mono">{r.sku}</td>
                      <td className="px-3 py-1.5">{r.name}</td>
                      <td className="px-3 py-1.5">{r.qtyPcs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={handleImport}
              disabled={importing}
              className="btn-primary gap-2"
            >
              {importing && <Loader2 className="h-4 w-4 animate-spin" />}
              Import {previewRows.length} Baris Sekarang
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

