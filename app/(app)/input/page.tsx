"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  PackagePlus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";

interface MasterItem {
  subcategory: string;
  barcode: string;
  sku: string;
  name: string;
}

interface ExistingBinloc {
  zone: string;
  row: string;
  binloc: string;
  lokasi: string;
  barcode: string;
  sku: string;
  name: string;
  subCategory: string;
  qtyPcs: string;
  status: "Terisi" | "Kosong";
}

function InputBinlocContent() {
  const searchParams = useSearchParams();

  // Lokasi (input bebas, prefill jika ada query param)
  const [zone, setZone] = useState(searchParams.get("zone") || "");
  const [row, setRow] = useState(searchParams.get("row") || "");
  const [binloc, setBinloc] = useState(searchParams.get("binloc") || "");

  // Data barang
  const [scanQuery, setScanQuery] = useState(searchParams.get("sku") || "");
  const [barcode, setBarcode] = useState("");
  const [sku, setSku] = useState(searchParams.get("sku") || "");
  const [name, setName] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [qtyPcs, setQtyPcs] = useState("1");

  // MasterIN suggestions
  const [suggestions, setSuggestions] = useState<MasterItem[]>([]);
  const [searchingMaster, setSearchingMaster] = useState(false);
  const [notInMaster, setNotInMaster] = useState(false);

  // Existing binlocs cache untuk info live lokasi
  const [existingRows, setExistingRows] = useState<ExistingBinloc[]>([]);

  // Submit & ConfirmDialog
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmDesc, setConfirmDesc] = useState("");
  const [expectedExistingSku, setExpectedExistingSku] = useState<string | undefined>(
    undefined
  );

  const scanRef = useRef<HTMLInputElement>(null);

  const loadExistingStok = useCallback(async () => {
    try {
      const res = await fetch("/api/stok");
      const json = await res.json();
      if (res.ok) setExistingRows(json.data || []);
    } catch {
      // Abaikan jika gagal memuat pratinjau lokasi
    }
  }, []);

  useEffect(() => {
    loadExistingStok();
  }, [loadExistingStok]);

  // Cek apakah lokasi yang diketik sudah ada di sheet
  const currentLokasiInfo = useMemo(() => {
    const z = zone.trim();
    const r = row.trim();
    const b = binloc.trim();
    if (!z || !r || !b) return null;
    return (
      existingRows.find(
        (item) => item.zone === z && item.row === r && item.binloc === b
      ) || null
    );
  }, [existingRows, zone, row, binloc]);

  const applyMasterItem = useCallback((item: MasterItem) => {
    setBarcode(item.barcode);
    setSku(item.sku);
    setName(item.name);
    setSubCategory(item.subcategory);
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

  // Jika ada ?sku= di URL saat awal buka, langsung lookup
  useEffect(() => {
    const initialSku = searchParams.get("sku");
    if (initialSku) {
      lookupMaster(initialSku);
    }
  }, [searchParams, lookupMaster]);

  const submitToServer = async (konfirmasi: boolean) => {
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
          subCategory: subCategory.trim(),
          qtyPcs: qtyPcs.trim() || "0",
          konfirmasi,
          expectedSku: konfirmasi ? expectedExistingSku : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan data");
      }

      if (json.needsConfirmation) {
        setExpectedExistingSku(json.existing?.sku);
        setConfirmDesc(json.message);
        setConfirmOpen(true);
        return;
      }

      toast.success(json.message || "Berhasil disimpan");
      setConfirmOpen(false);
      setExpectedExistingSku(undefined);
      // Reset barang untuk scan beruntun, fokus kembali ke scan input
      setScanQuery("");
      setBarcode("");
      setSku("");
      setName("");
      setSubCategory("");
      setQtyPcs("1");
      setSuggestions([]);
      setNotInMaster(false);
      await loadExistingStok();
      scanRef.current?.focus();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitToServer(false);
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
                required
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
                required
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
                required
              />
            </div>
          </div>

          {/* Info status lokasi saat ini */}
          {zone.trim() && row.trim() && binloc.trim() && (
            <div
              className={`rounded-xl p-3 text-xs flex items-start gap-2 border ${
                currentLokasiInfo?.status === "Terisi"
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-brand-50 border-line text-brand-700"
              }`}
            >
              {currentLokasiInfo?.status === "Terisi" ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Binloc {currentLokasiInfo.lokasi} saat ini TERISI:
                    </p>
                    <p>
                      SKU {currentLokasiInfo.sku} — {currentLokasiInfo.name} (Qty{" "}
                      {currentLokasiInfo.qtyPcs || "0"}). Menyimpan akan
                      menampilkan konfirmasi replace.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {currentLokasiInfo
                      ? `Binloc ${currentLokasiInfo.lokasi} tersedia (Kosong).`
                      : `Binloc ${zone.trim()}-${row.trim()}-${binloc.trim()} belum ada di sheet — akan dibuat baris baru otomatis.`}
                  </span>
                </>
              )}
            </div>
          )}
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
                    SKU: {item.sku} · Barcode: {item.barcode} · {item.subcategory}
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
                SubCategory
              </label>
              <input
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                placeholder="Subkategori"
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
          Simpan ke Binloc
        </button>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Replace Binloc"
        description={confirmDesc}
        confirmLabel="Ya, ganti"
        loading={submitting}
        onConfirm={() => submitToServer(true)}
        onCancel={() => setConfirmOpen(false)}
      />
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

