"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, MapPin, Package, Loader2, PackagePlus, ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/StatusBadge";

interface SkuLocation {
  lokasi: string;
  zone: string;
  row: string;
  binloc: string;
  qtyPcs: string;
  sisi: string;
}

interface SkuResult {
  sku: string;
  barcode: string;
  name: string;
  subcategory: string;
  inMaster: boolean;
  status: string;
  statusType: "unassigned" | "single" | "multiple";
  locations: SkuLocation[];
}

function CariSkuContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [results, setResults] = useState<SkuResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const runSearch = useCallback(async (kode: string) => {
    const trimmed = kode.trim();
    if (!trimmed) return;

    try {
      setLoading(true);
      setSearchedQuery(trimmed);
      const res = await fetch(`/api/sku/${encodeURIComponent(trimmed)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mencari SKU");
      setResults(json.results || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
    if (initialQuery) {
      setQuery(initialQuery);
      runSearch(initialQuery);
    }
  }, [initialQuery, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Cari SKU / Barcode</h2>
        <p className="text-sm text-ink-muted">
          Scan barcode atau ketik kode SKU / nama barang untuk melihat lokasi binloc
        </p>
      </div>

      {/* Form scan/cari */}
      <form onSubmit={handleSubmit} className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-brand-700" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Scan atau ketik barcode / SKU..."
            className="input-field pl-12 h-[52px] text-lg"
            autoFocus
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="btn-primary h-[52px] px-6 text-base gap-2"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Search className="h-5 w-5" />
          )}
          Cari
        </button>
      </form>

      {/* Hasil pencarian */}
      {loading && (
        <div className="card text-center py-12 text-sm text-ink-muted">
          Mencari data SKU & lokasi binloc...
        </div>
      )}

      {!loading && searchedQuery && results.length === 0 && (
        <div className="card text-center py-12">
          <Package className="h-12 w-12 text-ink-muted/50 mx-auto mb-3" />
          <p className="font-semibold text-ink">
            &ldquo;{searchedQuery}&rdquo; tidak ditemukan
          </p>
          <p className="text-xs text-ink-muted mt-1">
            Pastikan barcode/SKU benar atau periksa tab MasterIN.
          </p>
        </div>
      )}

      {!loading &&
        results.map((item, idx) => (
          <div key={`${item.sku}-${idx}`} className="card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">
                  {item.name || "(Tanpa nama)"}
                </h3>
                <p className="text-sm text-ink-muted mt-0.5">
                  SKU <span className="font-mono font-semibold text-ink">{item.sku || "—"}</span>
                  {" · "}
                  Barcode <span className="font-mono">{item.barcode || "—"}</span>
                  {item.subcategory ? ` · ${item.subcategory}` : ""}
                </p>
              </div>

              <StatusBadge
                variant={
                  item.statusType === "unassigned"
                    ? "tanpa-binloc"
                    : item.statusType === "multiple"
                    ? "multi"
                    : "terisi"
                }
                label={item.status}
              />
            </div>

            {item.locations.length > 0 ? (
              <div className="border-t border-line pt-3 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Lokasi Binloc ({item.locations.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {item.locations.map((loc) => (
                    <div
                      key={loc.lokasi}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-brand-50 border border-line"
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 text-brand-700 shrink-0" />
                        <div>
                          <p className="font-bold text-ink">{loc.lokasi}</p>
                          <p className="text-xs text-ink-muted">
                            Zone {loc.zone} · Row {loc.row} · Sisi {loc.sisi} · Qty{" "}
                            <span className="font-bold text-brand-700">{loc.qtyPcs || "0"}</span>
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/pindah?asal=${encodeURIComponent(loc.lokasi)}`}
                        className="btn-secondary px-2.5 py-1.5 text-xs gap-1 shrink-0"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Pindah
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="border-t border-line pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-800 bg-amber-50/70 rounded-xl p-3">
                <span>
                  SKU ini terdaftar di MasterIN, namun saat ini belum menempati binloc mana pun.
                </span>
                <Link
                  href={`/input?sku=${encodeURIComponent(item.sku || item.barcode)}`}
                  className="btn-primary px-3 py-2 text-xs gap-1.5 shrink-0"
                >
                  <PackagePlus className="h-4 w-4" />
                  Taruh di binloc
                </Link>
              </div>
            )}
          </div>
        ))}
    </div>
  );
}

export default function CariPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto card py-12 text-center text-sm text-ink-muted">
          Memuat halaman pencarian...
        </div>
      }
    >
      <CariSkuContent />
    </Suspense>
  );
}

