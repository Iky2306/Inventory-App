"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRightLeft, ArrowRight, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";

interface StokItem {
  zone: string;
  row: string;
  binloc: string;
  lokasi: string;
  barcode: string;
  sku: string;
  name: string;
  qtyPcs: string;
  status: "Terisi" | "Kosong";
}

function PindahContent() {
  const searchParams = useSearchParams();
  const initialAsal = searchParams.get("asal") || "";
  const initialSku = searchParams.get("sku") || "";

  const [rows, setRows] = useState<StokItem[]>([]);
  const [loadingRows, setLoadingRows] = useState(true);
  const [selectedAsalKey, setSelectedAsalKey] = useState("");

  // Tujuan (input bebas)
  const [tujuanZone, setTujuanZone] = useState("");
  const [tujuanRow, setTujuanRow] = useState("");
  const [tujuanBinloc, setTujuanBinloc] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmDesc, setConfirmDesc] = useState("");
  const [expectedTujuanSku, setExpectedTujuanSku] = useState<string | undefined>(
    undefined
  );

  const loadRows = useCallback(async () => {
    try {
      setLoadingRows(true);
      const res = await fetch("/api/stok");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat data binloc");
      setRows(json.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoadingRows(false);
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const occupiedRows = useMemo(
    () => rows.filter((r) => r.status === "Terisi"),
    [rows]
  );

  // Prefill pilihan asal saat data sudah dimuat jika ada query param ?asal=&sku=
  useEffect(() => {
    if (!initialAsal || selectedAsalKey || occupiedRows.length === 0) return;
    const match = initialSku
      ? occupiedRows.find((r) => r.lokasi === initialAsal && r.sku === initialSku)
      : occupiedRows.find((r) => r.lokasi === initialAsal);
    if (match) {
      setSelectedAsalKey(`${match.lokasi}::${match.sku}`);
    }
  }, [initialAsal, initialSku, occupiedRows, selectedAsalKey]);

  const asalItem = useMemo(
    () =>
      occupiedRows.find((r) => `${r.lokasi}::${r.sku}` === selectedAsalKey) || null,
    [occupiedRows, selectedAsalKey]
  );

  const tujuanLokasiStr =
    tujuanZone.trim() && tujuanRow.trim() && tujuanBinloc.trim()
      ? `${tujuanZone.trim()}-${tujuanRow.trim()}-${tujuanBinloc.trim()}`
      : "";

  const tujuanExisting = useMemo(() => {
    if (!tujuanLokasiStr) return null;
    return rows.find((r) => r.lokasi === tujuanLokasiStr) || null;
  }, [rows, tujuanLokasiStr]);

  const submitPindah = async (tujuanMode: "auto" | "merge" | "replace") => {
    if (!asalItem) {
      toast.error("Pilih binloc asal terlebih dahulu");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/stok/pindah", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asal: {
            zone: asalItem.zone,
            row: asalItem.row,
            binloc: asalItem.binloc,
          },
          tujuan: {
            zone: tujuanZone.trim(),
            row: tujuanRow.trim(),
            binloc: tujuanBinloc.trim(),
          },
          sku: asalItem.sku,
          tujuanMode,
          konfirmasi: tujuanMode !== "auto",
          expectedAsalSku: asalItem.sku,
          expectedTujuanSku: tujuanMode === "replace" ? expectedTujuanSku : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memindahkan SKU");

      if (json.needsConfirmation) {
        setExpectedTujuanSku(json.existingTujuan?.sku);
        setConfirmDesc(json.message);
        setConfirmOpen(true);
        return;
      }

      toast.success(json.message || "Berhasil dipindahkan");
      setConfirmOpen(false);
      setExpectedTujuanSku(undefined);
      setSelectedAsalKey("");
      setTujuanZone("");
      setTujuanRow("");
      setTujuanBinloc("");
      await loadRows();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPindah("auto");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-ink">Pindah SKU</h2>
        <p className="text-xs sm:text-sm text-ink-muted">
          Pindahkan barang dari binloc asal ke binloc tujuan (tujuan ditulis dulu, lalu asal dikosongkan)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 sm:space-y-6">
        {/* Binloc Asal */}
        <div className="space-y-2">
          <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-brand-700 flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            1. Pilih Binloc Asal (Terisi)
          </label>

          <select
            value={selectedAsalKey}
            onChange={(e) => setSelectedAsalKey(e.target.value)}
            disabled={loadingRows}
            className="input-field"
            required
          >
            <option value="">
              {loadingRows
                ? "Memuat daftar binloc..."
                : "-- Pilih binloc yang berisi SKU --"}
            </option>
            {occupiedRows.map((item) => {
              const key = `${item.lokasi}::${item.sku}`;
              return (
                <option key={key} value={key}>
                  {item.lokasi} · SKU {item.sku} — {item.name} (Qty {item.qtyPcs || "0"})
                </option>
              );
            })}
          </select>
        </div>

        {/* Binloc Tujuan */}
        <div className="space-y-2.5 sm:space-y-3 border-t border-line pt-4 sm:pt-5">
          <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-brand-700 flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            2. Lokasi Binloc Tujuan
          </label>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Zone
              </label>
              <input
                type="text"
                value={tujuanZone}
                onChange={(e) => setTujuanZone(e.target.value)}
                placeholder="cth: 1"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Row
              </label>
              <input
                type="text"
                value={tujuanRow}
                onChange={(e) => setTujuanRow(e.target.value)}
                placeholder="cth: 2"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Bin Loc
              </label>
              <input
                type="text"
                value={tujuanBinloc}
                onChange={(e) => setTujuanBinloc(e.target.value)}
                placeholder="cth: 205"
                className="input-field"
                required
              />
            </div>
          </div>

          {tujuanExisting?.status === "Terisi" && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2">
              Tujuan {tujuanExisting.lokasi} saat ini terisi SKU {tujuanExisting.sku} (
              {tujuanExisting.name}). Akan diminta konfirmasi replace.
            </p>
          )}
        </div>

        {/* Pratinjau Pindah */}
        {asalItem && tujuanLokasiStr && (
          <div className="rounded-xl bg-brand-50 border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div>
              <p className="font-bold text-ink">
                SKU {asalItem.sku} — {asalItem.name}
              </p>
              <p className="text-xs text-ink-muted">Qty: {asalItem.qtyPcs || "0"} pcs</p>
            </div>
            <div className="inline-flex items-center gap-2 font-bold text-brand-700 shrink-0">
              <span>{asalItem.lokasi}</span>
              <ArrowRight className="h-4 w-4" />
              <span>{tujuanLokasiStr}</span>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !asalItem || !tujuanLokasiStr}
          className="btn-primary w-full h-12 text-base gap-2"
        >
          {submitting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ArrowRightLeft className="h-5 w-5" />
          )}
          Pindahkan SKU
        </button>
      </form>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-ink">Binloc Tujuan Sudah Terisi</h3>
            <p className="text-sm text-ink-muted">{confirmDesc}</p>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="btn-secondary"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => submitPindah("replace")}
                disabled={submitting}
                className="btn-danger"
              >
                Timpa (Replace)
              </button>
              <button
                type="button"
                onClick={() => submitPindah("merge")}
                disabled={submitting}
                className="btn-primary gap-2"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Gabung (Multi-SKU)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PindahPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto card py-12 text-center text-sm text-ink-muted">
          Memuat halaman pindah...
        </div>
      }
    >
      <PindahContent />
    </Suspense>
  );
}

