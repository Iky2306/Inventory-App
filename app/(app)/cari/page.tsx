"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Search, MapPin, Package, Loader2, PackagePlus, ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/StatusBadge";

interface SkuLocation {
  rowIndex?: number;
  isPending?: boolean;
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
  department: string;
  inMaster: boolean;
  status: string;
  statusType: "unassigned" | "single" | "multiple";
  locations: SkuLocation[];
}

function CariSkuContent() {
  const { data: session } = useSession();
  const isLoggedIn = Boolean(session);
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
      <form onSubmit={handleSubmit} className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-brand-700" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Scan atau ketik barcode / SKU / nama..."
            className="input-field pl-10 sm:pl-11 h-11 sm:h-12 text-sm sm:text-base"
            autoFocus
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="btn-primary h-11 sm:h-12 px-5 text-sm sm:text-base gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
          ) : (
            <Search className="h-4 w-4 sm:h-5 sm:w-5" />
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
        results.map((item, idx) => {
          const totalQty = item.locations.reduce(
            (sum, loc) => sum + (Number(loc.qtyPcs) || 0),
            0
          );
          const statusLabel =
            item.statusType === "unassigned"
              ? "Belum Ada Binloc"
              : item.statusType === "multiple"
                ? `Tersedia · ${item.locations.length} Lokasi`
                : "Tersedia";

          return (
            <div key={`${item.sku}-${idx}`} className="card p-4 sm:p-5 space-y-4">
              {/* Header Produk */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {item.department ? (
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-line">
                      {item.department}
                    </span>
                  ) : (
                    <span />
                  )}
                  <StatusBadge
                    variant={
                      item.statusType === "unassigned"
                        ? "tanpa-binloc"
                        : item.statusType === "multiple"
                          ? "multi"
                          : "terisi"
                    }
                    label={statusLabel}
                  />
                </div>

                <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
                  {item.name || "(Tanpa nama)"}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                  <span>
                    SKU:{" "}
                    <span className="font-mono font-semibold text-ink">
                      {item.sku || "—"}
                    </span>
                  </span>
                  <span>
                    Barcode:{" "}
                    <span className="font-mono text-ink">
                      {item.barcode || "—"}
                    </span>
                  </span>
                </div>
              </div>

              {/* Lokasi Penyimpanan */}
              {item.locations.length > 0 ? (
                <div className="border-t border-line pt-3 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    <span>Lokasi Penyimpanan ({item.locations.length})</span>
                    {item.locations.length > 1 && (
                      <span className="text-brand-700">
                        Total: {totalQty} Pcs
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-line rounded-xl border border-line bg-brand-50/50 overflow-hidden">
                    {item.locations.map((loc, locIdx) => (
                      <div
                        key={`${loc.lokasi}-${locIdx}`}
                        className="flex items-center justify-between gap-3 p-3 bg-white/80"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                            <MapPin className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-sm sm:text-base font-extrabold text-ink tracking-wide">
                                {loc.lokasi}
                              </span>
                              {loc.isPending ? (
                                <StatusBadge variant="tanpa-binloc" label="Pending Putaway" />
                              ) : (
                                <StatusBadge
                                  variant={loc.sisi === "Ganjil" ? "ganjil" : "genap"}
                                  label={loc.sisi}
                                />
                              )}
                            </div>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {loc.isPending
                                ? `${loc.zone ? `Zone ${loc.zone}` : "Belum ada Zone"} · Row & Bin Loc belum diisi`
                                : `Zone ${loc.zone} · Row ${loc.row} · Bin ${loc.binloc}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right px-2.5 py-1 rounded-lg bg-brand-50 border border-line">
                            <p className="text-sm sm:text-base font-extrabold text-brand-700 leading-none">
                              {loc.qtyPcs || "0"}
                            </p>
                            <p className="text-[10px] font-semibold text-ink-muted uppercase mt-0.5">
                              Pcs
                            </p>
                          </div>

                          {isLoggedIn && (
                            loc.isPending ? (
                              <Link
                                href={`/input?rowIndex=${loc.rowIndex || ""}&zone=${encodeURIComponent(loc.zone)}&barcode=${encodeURIComponent(item.barcode)}&sku=${encodeURIComponent(item.sku)}&name=${encodeURIComponent(item.name)}&department=${encodeURIComponent(item.department)}&qty=${encodeURIComponent(loc.qtyPcs)}`}
                                className="btn-primary px-2.5 py-1.5 text-xs gap-1"
                              >
                                <PackagePlus className="h-3.5 w-3.5" />
                                Tempatkan
                              </Link>
                            ) : (
                              <Link
                                href={`/pindah?asal=${encodeURIComponent(loc.lokasi)}&sku=${encodeURIComponent(item.sku)}`}
                                className="btn-secondary px-2.5 py-1.5 text-xs gap-1"
                              >
                                <ArrowRightLeft className="h-3.5 w-3.5" />
                                Pindah
                              </Link>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="border-t border-line pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-800 bg-amber-50/70 rounded-xl p-3">
                  <span>
                    SKU terdaftar di MasterIN, namun saat ini belum ditempatkan di binloc mana pun.
                  </span>
                  {isLoggedIn && (
                    <Link
                      href={`/input?sku=${encodeURIComponent(item.sku || item.barcode)}`}
                      className="btn-primary px-3 py-2 text-xs gap-1.5 shrink-0"
                    >
                      <PackagePlus className="h-4 w-4" />
                      Taruh di binloc
                    </Link>
                  )}
                </div>
              )}
            </div>
          );
        })}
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

