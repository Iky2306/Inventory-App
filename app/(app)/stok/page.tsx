"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
} from "@tanstack/react-table";
import {
  RefreshCw,
  Search,
  ArrowUpDown,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  Pencil,
  ArrowRightLeft,
  Trash2,
  PackagePlus,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";

interface StokItem {
  rowIndex: number;
  zone: string;
  row: string;
  binloc: string;
  lokasi: string;
  barcode: string;
  sku: string;
  name: string;
  department: string;
  qtyPcs: string;
  status: "Terisi" | "Kosong" | "Belum Ada Binloc";
  sisi: "Ganjil" | "Genap" | "-";
}

const columnHelper = createColumnHelper<StokItem>();

export default function StokPage() {
  const [rows, setRows] = useState<StokItem[]>([]);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  // Filter states
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState("ALL");
  const [rowFilter, setRowFilter] = useState("ALL");
  const [sisiFilter, setSisiFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modal Ubah Qty & Kosongkan
  const [qtyTarget, setQtyTarget] = useState<StokItem | null>(null);
  const [newQty, setNewQty] = useState("");
  const [clearTarget, setClearTarget] = useState<StokItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await fetch(forceRefresh ? "/api/stok?refresh=1" : "/api/stok");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat data stok");

      setRows(json.data || []);
      setDuplicates(json.duplicates || []);
      if (forceRefresh) toast.success("Data stok diperbarui");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleSaveQty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtyTarget) return;
    try {
      setActionLoading(true);
      const res = await fetch("/api/stok/qty", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zone: qtyTarget.zone,
          row: qtyTarget.row,
          binloc: qtyTarget.binloc,
          rowIndex: qtyTarget.rowIndex,
          sku: qtyTarget.sku,
          qtyPcs: newQty.trim(),
          expectedQty: qtyTarget.qtyPcs,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengubah qty");
      toast.success(json.message);
      setQtyTarget(null);
      await loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmClear = async () => {
    if (!clearTarget) return;
    try {
      setActionLoading(true);
      const res = await fetch("/api/stok/kosongkan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zone: clearTarget.zone,
          row: clearTarget.row,
          binloc: clearTarget.binloc,
          rowIndex: clearTarget.rowIndex,
          sku: clearTarget.sku,
          expectedSku: clearTarget.sku,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengosongkan binloc");
      toast.success(json.message);
      setClearTarget(null);
      await loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  // Opsi dropdown filter dinamis
  const zones = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.zone).filter(Boolean))).sort(
        (a, b) => Number(a) - Number(b)
      ),
    [rows]
  );

  const rowOptions = useMemo(() => {
    const filtered =
      zoneFilter === "ALL" ? rows : rows.filter((r) => r.zone === zoneFilter);
    return Array.from(new Set(filtered.map((r) => r.row).filter(Boolean))).sort(
      (a, b) => Number(a) - Number(b)
    );
  }, [rows, zoneFilter]);

  const departments = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.department).filter(Boolean))).sort(),
    [rows]
  );

  // Data setelah filter
  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((item) => {
      if (zoneFilter !== "ALL" && item.zone !== zoneFilter) return false;
      if (rowFilter !== "ALL" && item.row !== rowFilter) return false;
      if (sisiFilter !== "ALL" && item.sisi !== sisiFilter) return false;
      if (deptFilter !== "ALL" && item.department !== deptFilter) return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.lokasi} ${item.barcode} ${item.sku} ${item.name} ${item.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, zoneFilter, rowFilter, sisiFilter, deptFilter, statusFilter, search]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("zone", {
        header: "Zone",
        cell: (info) => <span className="font-semibold">{info.getValue()}</span>,
      }),
      columnHelper.accessor("row", {
        header: "Row",
      }),
      columnHelper.accessor("binloc", {
        header: "Bin Loc",
        cell: (info) => (
          <div className="flex items-center gap-1.5">
            <span className="font-semibold">{info.getValue() || "—"}</span>
            {info.row.original.sisi !== "-" && (
              <StatusBadge
                variant={info.row.original.sisi === "Ganjil" ? "ganjil" : "genap"}
                label={info.row.original.sisi}
              />
            )}
          </div>
        ),
      }),
      columnHelper.accessor("barcode", {
        header: "Barcode",
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue() || "—"}</span>
        ),
      }),
      columnHelper.accessor("sku", {
        header: "SKU",
        cell: (info) => (
          <span className="font-mono text-xs font-semibold">
            {info.getValue() || "—"}
          </span>
        ),
      }),
      columnHelper.accessor("name", {
        header: "Nama Barang",
        cell: (info) => (
          <span className="font-medium text-ink">{info.getValue() || "—"}</span>
        ),
      }),
      columnHelper.accessor("department", {
        header: "Department",
        cell: (info) => (
          <span className="text-xs text-ink-muted">{info.getValue() || "—"}</span>
        ),
      }),
      columnHelper.accessor("qtyPcs", {
        header: "Qty",
        cell: (info) => (
          <span className="font-semibold">{info.getValue() || "—"}</span>
        ),
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const val = info.getValue();
          return (
            <StatusBadge
              variant={
                val === "Terisi"
                  ? "terisi"
                  : val === "Belum Ada Binloc"
                  ? "tanpa-binloc"
                  : "kosong"
              }
              label={val}
            />
          );
        },
      }),
      columnHelper.display({
        id: "aksi",
        header: "Aksi",
        cell: (info) => {
          const item = info.row.original;
          const isFilled = item.status === "Terisi";
          const isPending = item.status === "Belum Ada Binloc";
          const placeHref = isPending
            ? `/input?rowIndex=${item.rowIndex}&zone=${encodeURIComponent(item.zone)}&barcode=${encodeURIComponent(item.barcode)}&sku=${encodeURIComponent(item.sku)}&name=${encodeURIComponent(item.name)}&department=${encodeURIComponent(item.department)}&qty=${encodeURIComponent(item.qtyPcs)}`
            : `/input?zone=${encodeURIComponent(item.zone)}&row=${encodeURIComponent(item.row)}&binloc=${encodeURIComponent(item.binloc)}`;
          return (
            <div className="flex items-center gap-1.5">
              <Link
                href={placeHref}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-brand-700 text-brand-700 hover:bg-brand-50"
                title={isPending ? "Tempatkan ke binloc" : isFilled ? "Ganti isi binloc" : "Isi binloc"}
              >
                <PackagePlus className="h-3.5 w-3.5" />
                {isPending ? "Tempatkan" : isFilled ? "Ganti" : "Isi"}
              </Link>
              {(isFilled || isPending) && (
                <>
                  {isFilled && (
                    <Link
                      href={`/pindah?asal=${encodeURIComponent(item.lokasi)}&sku=${encodeURIComponent(item.sku)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-line text-ink hover:bg-brand-50"
                      title="Pindah ke binloc lain"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Pindah
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setQtyTarget(item);
                      setNewQty(item.qtyPcs || "0");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-line text-ink hover:bg-brand-50"
                    title="Ubah Qty"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Qty
                  </button>
                  <button
                    type="button"
                    onClick={() => setClearTarget(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-red-300 text-red-600 hover:bg-red-50"
                    title="Kosongkan binloc"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          );
        },
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 25 },
    },
  });

  const resetFilters = () => {
    setSearch("");
    setZoneFilter("ALL");
    setRowFilter("ALL");
    setSisiFilter("ALL");
    setDeptFilter("ALL");
    setStatusFilter("ALL");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Data Stok</h2>
          <p className="text-sm text-ink-muted">
            Menampilkan {filteredData.length} dari {rows.length} binloc
          </p>
        </div>

        <button
          onClick={() => loadData(true)}
          disabled={refreshing || loading}
          className="btn-secondary gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Muat ulang data
        </button>
      </div>

      {/* Peringatan duplikat kunci lokasi */}
      {duplicates.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">Ditemukan kunci lokasi dobel di sheet:</p>
            <p className="mt-0.5">{duplicates.join(", ")}. Harap periksa di tab DB_Monitoring.</p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Pencarian teks */}
          <div className="lg:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari lokasi, barcode, SKU, nama..."
              className="input-field pl-9 py-2 text-sm"
            />
          </div>

          <select
            value={zoneFilter}
            onChange={(e) => {
              setZoneFilter(e.target.value);
              setRowFilter("ALL");
            }}
            className="input-field py-2 text-sm"
          >
            <option value="ALL">Semua Zone</option>
            {zones.map((z) => (
              <option key={z} value={z}>
                Zone {z}
              </option>
            ))}
          </select>

          <select
            value={rowFilter}
            onChange={(e) => setRowFilter(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="ALL">Semua Row</option>
            {rowOptions.map((r) => (
              <option key={r} value={r}>
                Row {r}
              </option>
            ))}
          </select>

          <select
            value={sisiFilter}
            onChange={(e) => setSisiFilter(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="ALL">Semua Sisi</option>
            <option value="Ganjil">Ganjil</option>
            <option value="Genap">Genap</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="ALL">Semua Status</option>
            <option value="Terisi">Terisi</option>
            <option value="Kosong">Kosong</option>
            <option value="Belum Ada Binloc">Belum Ada Binloc</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="input-field py-2 text-sm sm:max-w-xs"
          >
            <option value="ALL">Semua Department</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {(search ||
            zoneFilter !== "ALL" ||
            rowFilter !== "ALL" ||
            sisiFilter !== "ALL" ||
            deptFilter !== "ALL" ||
            statusFilter !== "ALL") && (
            <button
              onClick={resetFilters}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Reset semua filter
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            Memuat data dari Lark Sheets...
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <PackageOpen className="h-12 w-12 text-brand-500/60 mb-3" />
            <p className="font-semibold text-ink">Belum ada data yang cocok</p>
            <p className="text-xs text-ink-muted mt-1">
              Coba ubah filter atau muat ulang data.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-line">
              {table.getRowModel().rows.map((row) => {
                const item = row.original;
                const isFilled = item.status === "Terisi";
                const isPending = item.status === "Belum Ada Binloc";
                const placeHref = isPending
                  ? `/input?rowIndex=${item.rowIndex}&zone=${encodeURIComponent(item.zone)}&barcode=${encodeURIComponent(item.barcode)}&sku=${encodeURIComponent(item.sku)}&name=${encodeURIComponent(item.name)}&department=${encodeURIComponent(item.department)}&qty=${encodeURIComponent(item.qtyPcs)}`
                  : `/input?zone=${encodeURIComponent(item.zone)}&row=${encodeURIComponent(item.row)}&binloc=${encodeURIComponent(item.binloc)}`;
                return (
                  <div key={row.id} className="p-4 space-y-2.5 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-ink text-sm">
                            {isPending
                              ? item.zone
                                ? `Zone ${item.zone}`
                                : "Belum Ada Lokasi"
                              : `Z${item.zone}-R${item.row}-${item.binloc}`}
                          </span>
                          {item.sisi !== "-" && (
                            <StatusBadge
                              variant={item.sisi === "Ganjil" ? "ganjil" : "genap"}
                              label={item.sisi}
                            />
                          )}
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {isPending
                            ? "Row & Bin Loc belum diisi"
                            : `Zone ${item.zone} · Row ${item.row} · Bin ${item.binloc}`}
                        </p>
                      </div>
                      <StatusBadge
                        variant={
                          isFilled
                            ? "terisi"
                            : isPending
                            ? "tanpa-binloc"
                            : "kosong"
                        }
                        label={item.status}
                      />
                    </div>

                    {isFilled || isPending ? (
                      <div className="rounded-xl bg-brand-50/70 p-2.5 space-y-1 text-xs">
                        <p className="font-semibold text-ink line-clamp-2">{item.name || "—"}</p>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-ink-muted">
                          <span>SKU: <strong className="font-mono text-ink">{item.sku || "—"}</strong></span>
                          {item.barcode && (
                            <span>Barcode: <span className="font-mono">{item.barcode}</span></span>
                          )}
                          <span>Qty: <strong className="text-brand-700">{item.qtyPcs || "0"}</strong></span>
                        </div>
                        {item.department && (
                          <p className="text-[11px] text-ink-muted">{item.department}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-ink-muted italic">Binloc kosong</p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Link
                        href={placeHref}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-brand-700 text-brand-700 hover:bg-brand-50"
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        {isPending ? "Tempatkan" : isFilled ? "Ganti" : "Isi"}
                      </Link>
                      {(isFilled || isPending) && (
                        <>
                          {isFilled && (
                            <Link
                              href={`/pindah?asal=${encodeURIComponent(item.lokasi)}&sku=${encodeURIComponent(item.sku)}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-line text-ink hover:bg-brand-50"
                            >
                              <ArrowRightLeft className="h-3.5 w-3.5" />
                              Pindah
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setQtyTarget(item);
                              setNewQty(item.qtyPcs || "0");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-line text-ink hover:bg-brand-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Qty
                          </button>
                          <button
                            type="button"
                            onClick={() => setClearTarget(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-300 text-red-600 hover:bg-red-50"
                            title="Kosongkan binloc"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Kosongkan
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-brand-100 text-brand-700 border-b border-line">
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id}>
                      {hg.headers.map((header) => (
                        <th
                          key={header.id}
                          onClick={header.column.getToggleSortingHandler()}
                          className="px-4 py-3 font-bold cursor-pointer select-none whitespace-nowrap"
                        >
                          <div className="inline-flex items-center gap-1">
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                          </div>
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row, i) => (
                    <tr
                      key={row.id}
                      className={`border-b border-line last:border-b-0 hover:bg-brand-100/60 transition-colors ${
                        i % 2 === 1 ? "bg-brand-50/60" : "bg-white"
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && filteredData.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-t border-line bg-white text-sm">
            <span className="text-ink-muted">
              Halaman {table.getState().pagination.pageIndex + 1} dari{" "}
              {table.getPageCount()}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="btn-secondary px-3 py-1.5 text-xs gap-1"
              >
                <ChevronLeft className="h-4 w-4" /> Sebelumnya
              </button>
              <button
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="btn-secondary px-3 py-1.5 text-xs gap-1"
              >
                Berikutnya <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Ubah Qty */}
      {qtyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <form onSubmit={handleSaveQty} className="card w-full max-w-sm space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-ink">
              Ubah Qty — {qtyTarget.lokasi}
            </h3>
            <p className="text-xs text-ink-muted">
              SKU {qtyTarget.sku} · {qtyTarget.name}
            </p>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Qty Baru (Pcs)
              </label>
              <input
                type="number"
                min={0}
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="input-field font-bold"
                autoFocus
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQtyTarget(null)}
                disabled={actionLoading}
                className="btn-secondary"
              >
                Batal
              </button>
              <button type="submit" disabled={actionLoading} className="btn-primary gap-2">
                {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Qty
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dialog Konfirmasi Kosongkan */}
      <ConfirmDialog
        open={Boolean(clearTarget)}
        title={`Kosongkan Binloc ${clearTarget?.lokasi || ""}?`}
        description={
          clearTarget
            ? `Data SKU ${clearTarget.sku} (${clearTarget.name}) di ${clearTarget.lokasi} akan dikosongkan.`
            : ""
        }
        confirmLabel="Ya, kosongkan"
        variant="danger"
        loading={actionLoading}
        onConfirm={handleConfirmClear}
        onCancel={() => setClearTarget(null)}
      />
    </div>
  );
}

