"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  PackagePlus,
  Search,
  Loader2,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";

interface MasterItem {
  department: string;
  barcode: string;
  sku: string;
  name: string;
}

function InputBinlocContent() {
  const searchParams = useSearchParams();
  const initialRowIndexParam = searchParams.get("rowIndex");
  const initialSourceRowIndex = initialRowIndexParam ? Number(initialRowIndexParam) : undefined;

  // Lokasi (input bebas, prefill jika ada query param)
  const [sourceRowIndex, setSourceRowIndex] = useState<number | undefined>(
    initialSourceRowIndex && !Number.isNaN(initialSourceRowIndex)
      ? initialSourceRowIndex
      : undefined
  );
  const [zone, setZone] = useState(searchParams.get("zone") || "");
  const [row, setRow] = useState(searchParams.get("row") || "");
  const [binloc, setBinloc] = useState(searchParams.get("binloc") || "");

  // Data barang
  const [scanQuery, setScanQuery] = useState(searchParams.get("sku") || "");
  const [barcode, setBarcode] = useState(searchParams.get("barcode") || "");
  const [sku, setSku] = useState(searchParams.get("sku") || "");
  const [name, setName] = useState(searchParams.get("name") || "");
  const [department, setDepartment] = useState(searchParams.get("department") || "");
  const [qtyPcs, setQtyPcs] = useState(searchParams.get("qty") || "1");

  // MasterIN suggestions
  const [suggestions, setSuggestions] = useState<MasterItem[]>([]);
  const [searchingMaster, setSearchingMaster] = useState(false);
  const [notInMaster, setNotInMaster] = useState(false);

  // Submit & ConfirmDialog
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [conflictType, setConflictType] = useState<"same_sku" | "multi_sku">("same_sku");
  const [confirmDesc, setConfirmDesc] = useState("");
  const [expectedExistingSku, setExpectedExistingSku] = useState<string | undefined>(
    undefined
  );

  const scanRef = useRef<HTMLInputElement>(null);

  const applyMasterItem = useCallback((item: MasterItem) => {
    setBarcode(item.barcode);
    setSku(item.sku);
    setName(item.name);
    setDepartment(item.department);
    setSuggestions([]);
    setNotInMaster(false);
  }, []);

  const lookupMaster = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) {
        setSuggestions([]);
        setNotInMaster(false);
        return;
      }

      try {
        setSearchingMaster(true);
        const res = await fetch(
          `/api/master?q=${encodeURIComponent(trimmed)}&limit=10`
        );
        const json = await res.json();
        if (!res.ok) return;

        const items: MasterItem[] = json.data || [];
        if (items.length === 0) {
          setSuggestions([]);
          setNotInMaster(true);
          return;
        }

        setNotInMaster(false);
        // Jika hanya 1 kecocokan persis (barcode atau SKU), langsung autofill
        const exact = items.filter(
          (i) =>
            i.barcode.toLowerCase() === trimmed.toLowerCase() ||
            i.sku.toLowerCase() === trimmed.toLowerCase()
        );
        if (exact.length === 1) {
          applyMasterItem(exact[0]);
        } else {
          setSuggestions(items);
        }
      } finally {
        setSearchingMaster(false);
      }
    },
    [applyMasterItem]
  );

  // Jika ada ?sku= di URL saat awal buka (tanpa ?name=), langsung lookup
  useEffect(() => {
    const initialSku = searchParams.get("sku");
    const initialName = searchParams.get("name");
    if (initialSku && !initialName) {
      lookupMaster(initialSku);
    }
  }, [searchParams, lookupMaster]);

  const submitToServer = async (mode: "auto" | "merge" | "replace") => {
    try {
      setSubmitting(true);
      const res = await fetch("/api/stok/isi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zone: zone.trim(),
          row: row.trim(),
          binloc: binloc.trim(),
          barcode: barcode.trim(),
          sku: sku.trim(),
          name: name.trim(),
          department: department.trim(),
          qtyPcs: qtyPcs.trim() || "0",
          mode,
          konfirmasi: mode !== "auto",
          expectedSku: mode === "replace" ? expectedExistingSku : undefined,
          sourceRowIndex,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan data");
      }

      if (json.needsConfirmation) {
        setExpectedExistingSku(json.existing?.sku);
        setConflictType(json.conflictType || "same_sku");
        setConfirmDesc(json.message);
        setConfirmOpen(true);
        return;
      }

      toast.success(json.message || "Berhasil disimpan");
      setConfirmOpen(false);
      setExpectedExistingSku(undefined);
      setSourceRowIndex(undefined);
      // Reset barang untuk scan beruntun, fokus kembali ke scan input
      setScanQuery("");
      setBarcode("");
      setSku("");
      setName("");
      setDepartment("");
      setQtyPcs("1");
      setSuggestions([]);
      setNotInMaster(false);
      scanRef.current?.focus();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitToServer("auto");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-ink">Input / Isi Binloc</h2>
        <p className="text-xs sm:text-sm text-ink-muted">
          Masukkan lokasi Zone, Row, Bin Loc lalu scan barcode atau ketik SKU
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 sm:space-y-6">
        {/* Bagian 1: Lokasi */}
        <div className="space-y-2.5 sm:space-y-3">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-brand-700 flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            1. Lokasi Binloc
          </h3>

          {sourceRowIndex && (
            <p className="text-xs text-brand-700 bg-brand-50 border border-line rounded-xl px-3 py-2">
              Menempatkan item pending (baris #{sourceRowIndex}) — isi Zone, Row, dan Bin Loc tujuan lalu simpan.
            </p>
          )}

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Zone
              </label>
              <input
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="cth: 1"
                className="input-field"
                required={Boolean(sourceRowIndex)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Row
              </label>
              <input
                type="text"
                value={row}
                onChange={(e) => setRow(e.target.value)}
                placeholder="cth: 1"
                className="input-field"
                required={Boolean(sourceRowIndex)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Bin Loc
              </label>
              <input
                type="text"
                value={binloc}
                onChange={(e) => setBinloc(e.target.value)}
                placeholder="cth: 101"
                className="input-field"
                required={Boolean(sourceRowIndex)}
              />
            </div>
          </div>
        </div>

        {/* Bagian 2: Scan / Cari Produk dari MasterIN */}
        <div className="space-y-3 border-t border-line pt-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-brand-700 flex items-center gap-2">
            <Search className="h-4 w-4" />
            2. Scan Barcode / Cari SKU (MasterIN)
          </h3>

          <div className="flex gap-2">
            <input
              ref={scanRef}
              type="text"
              value={scanQuery}
              onChange={(e) => setScanQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  lookupMaster(scanQuery);
                }
              }}
              placeholder="Scan barcode atau ketik SKU / nama barang..."
              className="input-field h-[52px] text-lg flex-1"
              autoFocus
            />
            <button
              type="button"
              onClick={() => lookupMaster(scanQuery)}
              disabled={searchingMaster || !scanQuery.trim()}
              className="btn-secondary h-[52px] px-4"
            >
              {searchingMaster ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "Cari"
              )}
            </button>
          </div>

          {/* Daftar pilihan jika cocok lebih dari satu */}
          {suggestions.length > 0 && (
            <div className="rounded-xl border border-line bg-brand-50/70 divide-y divide-line max-h-60 overflow-y-auto">
              {suggestions.map((item, idx) => (
                <button
                  key={`${item.sku}-${item.barcode}-${idx}`}
                  type="button"
                  onClick={() => applyMasterItem(item)}
                  className="w-full text-left px-3 py-2.5 hover:bg-brand-100 transition-colors"
                >
                  <p className="text-sm font-bold text-ink">{item.name}</p>
                  <p className="text-xs text-ink-muted">
                    SKU: {item.sku} · Barcode: {item.barcode} · {item.department}
                  </p>
                </button>
              ))}
            </div>
          )}

          {notInMaster && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Tidak ditemukan di MasterIN. Anda dapat mengisi detail produk secara manual di bawah ini.
            </p>
          )}
        </div>

        {/* Bagian 3: Detail Produk & Qty */}
        <div className="space-y-3 border-t border-line pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Barcode
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Barcode barang"
                className="input-field text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                SKU *
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Kode SKU"
                className="input-field text-sm font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Nama Barang *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Terisi otomatis dari MasterIN"
              className="input-field text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Department"
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Qty (Pcs)
              </label>
              <input
                type="number"
                min={0}
                value={qtyPcs}
                onChange={(e) => setQtyPcs(e.target.value)}
                placeholder="0"
                className="input-field text-sm font-bold"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full h-12 text-base gap-2"
        >
          {submitting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <PackagePlus className="h-5 w-5" />
          )}
          Simpan
        </button>
      </form>

      {confirmOpen && conflictType === "multi_sku" ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="card w-full max-w-md space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-ink">Binloc Sudah Terisi</h3>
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
                onClick={() => submitToServer("replace")}
                disabled={submitting}
                className="btn-danger"
              >
                Ganti (Replace)
              </button>
              <button
                type="button"
                onClick={() => submitToServer("merge")}
                disabled={submitting}
                className="btn-primary gap-2"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Gabung (Multi-SKU)
              </button>
            </div>
          </div>
        </div>
      ) : (
        <ConfirmDialog
          open={confirmOpen}
          title="Perbarui Data SKU di Binloc"
          description={confirmDesc}
          confirmLabel="Ya, perbarui"
          loading={submitting}
          onConfirm={() => submitToServer("replace")}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </div>
  );
}

export default function InputPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto card py-12 text-center text-sm text-ink-muted">
          Memuat halaman input...
        </div>
      }
    >
      <InputBinlocContent />
    </Suspense>
  );
}

