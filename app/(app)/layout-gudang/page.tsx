"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Search,
  RefreshCw,
  PackagePlus,
  ArrowRightLeft,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/StatusBadge";

interface StokItem {
  zone: string;
  row: string;
  binloc: string;
  lokasi: string;
  barcode: string;
  sku: string;
  name: string;
  department: string;
  qtyPcs: string;
  status: "Terisi" | "Kosong";
  sisi: "Ganjil" | "Genap";
}

interface BinlocSlot {
  zone: string;
  row: string;
  binloc: string;
  lokasi: string;
  sisi: "Ganjil" | "Genap";
  status: "Terisi" | "Kosong";
  items: StokItem[];
}

export default function LayoutGudangPage() {
  const [rows, setRows] = useState<StokItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedZone, setSelectedZone] = useState<string>("ALL");
  const [highlightQuery, setHighlightQuery] = useState("");
  const [selectedBin, setSelectedBin] = useState<BinlocSlot | null>(null);

  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await fetch(forceRefresh ? "/api/stok?refresh=1" : "/api/stok");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat layout");
      setRows(json.data || []);
      if (forceRefresh) toast.success("Layout gudang diperbarui");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const zones = useMemo(
    () =>
      Array.from(
        new Set(
          rows
            .filter((r) => r.zone && r.row && r.binloc)
            .map((r) => r.zone)
        )
      ).sort((a, b) => Number(a) - Number(b)),
    [rows]
  );

  // Kelompokkan per Zone -> Row -> { ganjil[], genap[] } dengan slot unik per Binloc
  const grouped = useMemo(() => {
    const placed = rows.filter((r) => r.zone && r.row && r.binloc);
    const visible =
      selectedZone === "ALL" ? placed : placed.filter((r) => r.zone === selectedZone);

    // Kumpulkan semua item per lokasi fisik unik
    const slotMap = new Map<string, BinlocSlot>();
    for (const item of visible) {
      let slot = slotMap.get(item.lokasi);
      if (!slot) {
        slot = {
          zone: item.zone,
          row: item.row,
          binloc: item.binloc,
          lokasi: item.lokasi,
          sisi: item.sisi,
          status: "Kosong",
          items: [],
        };
        slotMap.set(item.lokasi, slot);
      }
      if (item.status === "Terisi" && item.sku) {
        slot.status = "Terisi";
        slot.items.push(item);
      }
    }

    const map = new Map<
      string,
      { zone: string; row: string; ganjil: BinlocSlot[]; genap: BinlocSlot[] }
    >();

    for (const slot of Array.from(slotMap.values())) {
      const key = `${slot.zone}-${slot.row}`;
      if (!map.has(key)) {
        map.set(key, { zone: slot.zone, row: slot.row, ganjil: [], genap: [] });
      }
      const group = map.get(key)!;
      if (slot.sisi === "Ganjil") group.ganjil.push(slot);
      else group.genap.push(slot);
    }

    return Array.from(map.values()).sort(
      (a, b) => Number(a.zone) - Number(b.zone) || Number(a.row) - Number(b.row)
    );
  }, [rows, selectedZone]);

  const isHighlighted = (slot: BinlocSlot) => {
    const q = highlightQuery.trim().toLowerCase();
    if (!q) return false;
    if (slot.lokasi.toLowerCase().includes(q)) return true;
    return slot.items.some(
      (item) =>
        item.sku.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Layout / Peta Gudang</h2>
          <p className="text-sm text-ink-muted">
            Visual posisi pallet per Zone & Row (Ganjil di kiri, Genap di kanan)
          </p>
        </div>

        <button
          onClick={() => loadData(true)}
          disabled={refreshing || loading}
          className="btn-secondary gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Muat ulang
        </button>
      </div>

      {/* Filter & Legend */}
      <div className="card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="input-field py-2 text-sm sm:w-44"
          >
            <option value="ALL">Semua Zone</option>
            {zones.map((z) => (
              <option key={z} value={z}>
                Zone {z}
              </option>
            ))}
          </select>

          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={highlightQuery}
              onChange={(e) => setHighlightQuery(e.target.value)}
              placeholder="Sorot SKU / Barcode / Nama..."
              className="input-field pl-9 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-brand-100 border border-brand-700" />
            Terisi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-gray-100 border border-dashed border-gray-400" />
            Kosong
          </span>
        </div>
      </div>

      {/* Grid per Row */}
      {loading ? (
        <div className="card py-12 text-center text-sm text-ink-muted">
          Memuat peta gudang...
        </div>
      ) : grouped.length === 0 ? (
        <div className="card py-12 text-center space-y-3">
          <MapPin className="h-12 w-12 text-brand-500/50 mx-auto" />
          <p className="font-semibold text-ink">Belum ada binloc terdaftar</p>
          <p className="text-xs text-ink-muted">
            Mulai isi binloc pertama di menu Input untuk memunculkan peta gudang.
          </p>
          <Link href="/input" className="btn-primary inline-flex gap-2 text-sm">
            <PackagePlus className="h-4 w-4" />
            Isi Binloc Pertama
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={`${group.zone}-${group.row}`} className="card space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <h3 className="font-bold text-ink">
                  Zone {group.zone} · Row {group.row}
                </h3>
                <span className="text-xs text-ink-muted">
                  {group.ganjil.length + group.genap.length} pallet
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Sisi Ganjil (Kiri) */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                    Ganjil (Kiri)
                  </p>
                  {group.ganjil.length === 0 ? (
                    <p className="text-xs text-ink-muted italic">Tidak ada binloc ganjil</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {group.ganjil.map((slot) => {
                        const hl = isHighlighted(slot);
                        const label =
                          slot.status === "Kosong"
                            ? "Kosong"
                            : slot.items.length > 1
                            ? `${slot.items.length} SKU`
                            : slot.items[0].sku;
                        return (
                          <button
                            key={slot.lokasi}
                            type="button"
                            onClick={() => setSelectedBin(slot)}
                            className={`min-w-[82px] px-3 py-2 rounded-xl text-left transition-all border ${
                              slot.status === "Terisi"
                                ? "bg-brand-100 border-brand-500 text-brand-700 hover:bg-brand-100/80"
                                : "bg-gray-100 border-dashed border-gray-400 text-gray-600 hover:bg-gray-200/70"
                            } ${
                              hl ? "ring-2 ring-brand-700 shadow-md scale-105" : ""
                            }`}
                          >
                            <p className="font-bold text-sm">{slot.binloc}</p>
                            <p className="text-[11px] truncate max-w-[90px] font-medium">
                              {label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Sisi Genap (Kanan) */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                    Genap (Kanan)
                  </p>
                  {group.genap.length === 0 ? (
                    <p className="text-xs text-ink-muted italic">Tidak ada binloc genap</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {group.genap.map((slot) => {
                        const hl = isHighlighted(slot);
                        const label =
                          slot.status === "Kosong"
                            ? "Kosong"
                            : slot.items.length > 1
                            ? `${slot.items.length} SKU`
                            : slot.items[0].sku;
                        return (
                          <button
                            key={slot.lokasi}
                            type="button"
                            onClick={() => setSelectedBin(slot)}
                            className={`min-w-[82px] px-3 py-2 rounded-xl text-left transition-all border ${
                              slot.status === "Terisi"
                                ? "bg-brand-100 border-brand-500 text-brand-700 hover:bg-brand-100/80"
                                : "bg-gray-100 border-dashed border-gray-400 text-gray-600 hover:bg-gray-200/70"
                            } ${
                              hl ? "ring-2 ring-brand-700 shadow-md scale-105" : ""
                            }`}
                          >
                            <p className="font-bold text-sm">{slot.binloc}</p>
                            <p className="text-[11px] truncate max-w-[90px] font-medium">
                              {label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Panel Detail Binloc */}
      {selectedBin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-ink">
                  Binloc {selectedBin.lokasi}
                </h3>
                <p className="text-xs text-ink-muted">
                  Zone {selectedBin.zone} · Row {selectedBin.row} · Sisi{" "}
                  {selectedBin.sisi}
                </p>
              </div>
              <button
                onClick={() => setSelectedBin(null)}
                className="p-1.5 rounded-lg hover:bg-brand-50 text-ink-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge
                variant={selectedBin.status === "Terisi" ? "terisi" : "kosong"}
                label={selectedBin.status}
              />
              {selectedBin.items.length > 1 && (
                <StatusBadge
                  variant="multi"
                  label={`${selectedBin.items.length} SKU (Multi-SKU)`}
                />
              )}
            </div>

            {selectedBin.status === "Terisi" ? (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {selectedBin.items.map((item) => (
                  <div
                    key={`${item.lokasi}-${item.sku}`}
                    className="rounded-xl bg-brand-50 border border-line p-3 space-y-1.5 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-ink leading-snug">{item.name}</p>
                      <Link
                        href={`/pindah?asal=${encodeURIComponent(selectedBin.lokasi)}&sku=${encodeURIComponent(item.sku)}`}
                        className="btn-secondary px-2 py-1 text-xs gap-1 shrink-0"
                      >
                        <ArrowRightLeft className="h-3 w-3" />
                        Pindah
                      </Link>
                    </div>
                    <p className="text-xs text-ink-muted">
                      SKU: <span className="font-mono font-semibold text-ink">{item.sku}</span> · Barcode:{" "}
                      <span className="font-mono">{item.barcode || "—"}</span>
                    </p>
                    <p className="text-xs text-ink-muted">
                      Department: {item.department || "—"} · Qty:{" "}
                      <span className="font-bold text-brand-700">
                        {item.qtyPcs || "0"} pcs
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                Binloc ini sedang kosong dan siap diisi SKU baru.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Link
                href={`/input?zone=${encodeURIComponent(selectedBin.zone)}&row=${encodeURIComponent(selectedBin.row)}&binloc=${encodeURIComponent(selectedBin.binloc)}`}
                className="btn-primary text-sm gap-1.5"
              >
                <PackagePlus className="h-4 w-4" />
                {selectedBin.status === "Terisi" ? "Tambah / Ganti SKU" : "Isi binloc"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

