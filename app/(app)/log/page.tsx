"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, RefreshCw, Search, Info } from "lucide-react";
import { toast } from "sonner";

interface LogEntry {
  waktu: string;
  username: string;
  aksi: string;
  lokasiAsal: string;
  lokasiTujuan: string;
  skuLama: string;
  skuBaru: string;
  qtyLama: string;
  qtyBaru: string;
}

export default function LogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [aksiFilter, setAksiFilter] = useState("ALL");

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/log");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat log");
      setConfigured(Boolean(json.configured));
      setLogs(json.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (aksiFilter !== "ALL" && l.aksi !== aksiFilter) return false;
      if (q) {
        const hay = `${l.waktu} ${l.username} ${l.aksi} ${l.lokasiAsal} ${l.lokasiTujuan} ${l.skuLama} ${l.skuBaru}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, aksiFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Log Aktivitas</h2>
          <p className="text-sm text-ink-muted">
            Riwayat perubahan binloc (Isi, Replace, Pindah, Edit Qty, Kosongkan)
          </p>
        </div>

        <button onClick={loadLogs} disabled={loading} className="btn-secondary gap-2 self-start sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Muat ulang
        </button>
      </div>

      {!configured && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
          <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Tab Log belum terhubung</p>
            <p className="mt-0.5">
              Buat tab <code>Log</code> di Lark Sheets lalu isi <code>LARK_SHEET_ID_LOG</code> di <code>.env.local</code> agar riwayat tersimpan otomatis.
            </p>
          </div>
        </div>
      )}

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari user, lokasi, atau SKU..."
            className="input-field pl-9 py-2 text-sm"
          />
        </div>
        <select
          value={aksiFilter}
          onChange={(e) => setAksiFilter(e.target.value)}
          className="input-field py-2 text-sm sm:w-48"
        >
          <option value="ALL">Semua Aksi</option>
          <option value="ISI">ISI</option>
          <option value="PENDING">PENDING</option>
          <option value="GABUNG">GABUNG</option>
          <option value="REPLACE">REPLACE</option>
          <option value="PINDAH">PINDAH</option>
          <option value="PINDAH+GABUNG">PINDAH+GABUNG</option>
          <option value="PINDAH+REPLACE">PINDAH+REPLACE</option>
          <option value="EDIT">EDIT</option>
          <option value="KOSONGKAN">KOSONGKAN</option>
        </select>
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-ink-muted">Memuat log...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <ClipboardList className="h-12 w-12 text-brand-500/50 mb-3" />
            <p className="font-semibold text-ink">Belum ada catatan aktivitas</p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-line">
              {filtered.map((l, i) => (
                <div key={i} className="p-4 space-y-2 bg-white text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full font-bold bg-brand-100 text-brand-700">
                      {l.aksi}
                    </span>
                    <span className="text-ink-muted">{l.waktu}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">User: {l.username}</span>
                    <span className="font-mono text-ink-muted">
                      {l.lokasiAsal || "—"} → {l.lokasiTujuan || "—"}
                    </span>
                  </div>
                  <div className="rounded-xl bg-brand-50/70 p-2 space-y-0.5 text-ink-muted">
                    <div>
                      SKU: <span className="font-mono text-ink">{l.skuLama || "—"}</span> →{" "}
                      <span className="font-mono text-ink font-semibold">{l.skuBaru || "—"}</span>
                    </div>
                    <div>
                      Qty: <span className="text-ink">{l.qtyLama || "—"}</span> →{" "}
                      <span className="text-ink font-semibold">{l.qtyBaru || "—"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-brand-100 text-brand-700 border-b border-line">
                  <tr>
                    <th className="px-4 py-3 font-bold">Waktu</th>
                    <th className="px-4 py-3 font-bold">User</th>
                    <th className="px-4 py-3 font-bold">Aksi</th>
                    <th className="px-4 py-3 font-bold">Asal</th>
                    <th className="px-4 py-3 font-bold">Tujuan</th>
                    <th className="px-4 py-3 font-bold">SKU Lama → Baru</th>
                    <th className="px-4 py-3 font-bold">Qty Lama → Baru</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l, i) => (
                    <tr key={i} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-2.5 whitespace-nowrap text-xs">{l.waktu}</td>
                      <td className="px-4 py-2.5 font-semibold">{l.username}</td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand-100 text-brand-700">
                          {l.aksi}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">{l.lokasiAsal || "—"}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{l.lokasiTujuan || "—"}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {l.skuLama || "—"} → {l.skuBaru || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {l.qtyLama || "—"} → {l.qtyBaru || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

