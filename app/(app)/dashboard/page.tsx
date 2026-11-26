"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  CheckCircle2,
  CircleDashed,
  Percent,
  PackageCheck,
  AlertTriangle,
  RefreshCw,
  ClipboardList,
  ArrowRight,
  Layers,
  Rows3,
} from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/StatCard";
import { OccupancyChart, OccupancyPoint } from "@/components/OccupancyChart";

interface ZoneSummary extends OccupancyPoint {
  rowCount: number;
}

interface DashboardData {
  totalZone: number;
  totalRow: number;
  totalBinloc: number;
  terisi: number;
  kosong: number;
  okupansi: number;
  totalSkuUnik: number;
  totalMasterSku: number;
  skuTanpaBinloc: number;
  okupansiPerZone: ZoneSummary[];
  okupansiPerRow: OccupancyPoint[];
  recentLogs: Array<{
    waktu: string;
    username: string;
    aksi: string;
    lokasiAsal: string;
    lokasiTujuan?: string;
    skuBaru?: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rowZoneFilter, setRowZoneFilter] = useState("ALL");

  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await fetch(
        forceRefresh ? "/api/dashboard?refresh=1" : "/api/dashboard"
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat dashboard");
      setData(json);
      if (forceRefresh) toast.success("Data dashboard diperbarui");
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

  return (
    <div className="space-y-6">
      {/* Header halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Dashboard</h2>
          <p className="text-sm text-ink-muted">
            Ringkasan binloc dan okupansi gudang DC2 Argo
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

      {/* Stat Cards (8 KPI: termasuk Total Zone & Total Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Zone"
          value={loading ? "—" : data?.totalZone.toLocaleString("id-ID") ?? "0"}
          sublabel="Jumlah zona aktif"
          icon={<Layers className="h-5 w-5" />}
        />
        <StatCard
          label="Total Row"
          value={loading ? "—" : data?.totalRow.toLocaleString("id-ID") ?? "0"}
          sublabel="Total row di seluruh zone"
          icon={<Rows3 className="h-5 w-5" />}
        />
        <StatCard
          label="Total Pallet"
          value={loading ? "—" : data?.totalBinloc.toLocaleString("id-ID") ?? "0"}
          sublabel="Total posisi pallet"
          icon={<Boxes className="h-5 w-5" />}
        />
        <StatCard
          label="Okupansi"
          value={loading ? "—" : `${data?.okupansi ?? 0}%`}
          sublabel="Persentase binloc terisi"
          icon={<Percent className="h-5 w-5" />}
        />
        <StatCard
          label="Binloc Terisi"
          value={loading ? "—" : data?.terisi.toLocaleString("id-ID") ?? "0"}
          sublabel="Memiliki SKU aktif"
          tone="green"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="Binloc Kosong"
          value={loading ? "—" : data?.kosong.toLocaleString("id-ID") ?? "0"}
          sublabel="Siap diisi barang"
          tone="gray"
          icon={<CircleDashed className="h-5 w-5 text-gray-500" />}
        />
        <StatCard
          label="Total SKU Unik"
          value={loading ? "—" : data?.totalSkuUnik.toLocaleString("id-ID") ?? "0"}
          sublabel="SKU yang sedang menempati binloc"
          icon={<PackageCheck className="h-5 w-5" />}
        />
        <StatCard
          label="SKU Tanpa Binloc"
          value={loading ? "—" : data?.skuTanpaBinloc.toLocaleString("id-ID") ?? "0"}
          sublabel={
            data
              ? `Dari ${data.totalMasterSku.toLocaleString("id-ID")} SKU di MasterIN`
              : "Ada di MasterIN, belum di binloc"
          }
          tone="amber"
          icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
        />
      </div>

      {/* Ringkasan per Zone & per Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tabel Ringkasan Zone */}
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-line">
            <h3 className="text-base font-bold text-ink">
              Ringkasan per Zone
            </h3>
            <p className="text-xs text-ink-muted">
              Jumlah Row dan Pallet/Binloc di setiap Zone
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-brand-100 text-brand-700 border-b border-line">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Zone</th>
                  <th className="px-4 py-2.5 font-bold text-right">Jml Row</th>
                  <th className="px-4 py-2.5 font-bold text-right">Total Pallet</th>
                  <th className="px-4 py-2.5 font-bold text-right">Terisi</th>
                  <th className="px-4 py-2.5 font-bold text-right">Kosong</th>
                  <th className="px-4 py-2.5 font-bold text-right">Okupansi</th>
                </tr>
              </thead>
              <tbody>
                {!data || data.okupansiPerZone.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-ink-muted">
                      Belum ada data Zone.
                    </td>
                  </tr>
                ) : (
                  data.okupansiPerZone.map((z) => (
                    <tr key={z.zoneId} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-2.5 font-bold text-ink">{z.label}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{z.rowCount}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{z.total}</td>
                      <td className="px-4 py-2.5 text-right text-brand-700 font-semibold">{z.terisi}</td>
                      <td className="px-4 py-2.5 text-right text-ink-muted">{z.kosong}</td>
                      <td className="px-4 py-2.5 text-right font-bold">{z.persen}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tabel Ringkasan Pallet/Binloc per Row */}
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-ink">
                Total Pallet per Row
              </h3>
              <p className="text-xs text-ink-muted">
                Rincian kapasitas pallet di setiap Row
              </p>
            </div>
            <select
              value={rowZoneFilter}
              onChange={(e) => setRowZoneFilter(e.target.value)}
              className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs text-ink"
            >
              <option value="ALL">Semua Zone</option>
              {data?.okupansiPerZone.map((z) => (
                <option key={z.zoneId} value={z.zoneId}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-sm text-left">
              <thead className="bg-brand-100 text-brand-700 border-b border-line sticky top-0">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Zone</th>
                  <th className="px-4 py-2.5 font-bold">Row</th>
                  <th className="px-4 py-2.5 font-bold text-right">Total Pallet</th>
                  <th className="px-4 py-2.5 font-bold text-right">Terisi</th>
                  <th className="px-4 py-2.5 font-bold text-right">Kosong</th>
                  <th className="px-4 py-2.5 font-bold text-right">Okupansi</th>
                </tr>
              </thead>
              <tbody>
                {!data || data.okupansiPerRow.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-ink-muted">
                      Belum ada data Row.
                    </td>
                  </tr>
                ) : (
                  data.okupansiPerRow
                    .filter((r) => rowZoneFilter === "ALL" || r.zoneId === rowZoneFilter)
                    .map((r) => (
                      <tr key={r.label} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-2.5 font-semibold">Zone {r.zoneId}</td>
                        <td className="px-4 py-2.5 font-bold text-ink">Row {r.rowId}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{r.total}</td>
                        <td className="px-4 py-2.5 text-right text-brand-700 font-semibold">{r.terisi}</td>
                        <td className="px-4 py-2.5 text-right text-ink-muted">{r.kosong}</td>
                        <td className="px-4 py-2.5 text-right font-bold">{r.persen}%</td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Grafik & Aktivitas Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <OccupancyChart
            perZone={data?.okupansiPerZone || []}
            perRow={data?.okupansiPerRow || []}
          />
        </div>

        {/* Aktivitas Terbaru */}
        <div className="card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-brand-700" />
              Aktivitas Terbaru
            </h3>
            <Link
              href="/stok"
              className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              Lihat stok <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {data?.recentLogs && data.recentLogs.length > 0 ? (
            <ul className="space-y-3 text-sm">
              {data.recentLogs.map((log, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-brand-50 border border-line"
                >
                  <p className="font-semibold text-ink">
                    {log.username} · {log.aksi}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {log.lokasiAsal}
                    {log.lokasiTujuan ? ` → ${log.lokasiTujuan}` : ""}
                    {log.skuBaru ? ` · SKU ${log.skuBaru}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center text-sm text-ink-muted">
              <ClipboardList className="h-10 w-10 text-brand-500/50 mb-2" />
              <p>Belum ada riwayat aktivitas.</p>
              <p className="text-xs mt-1">
                Riwayat akan muncul setelah tab Log dan fitur tulis aktif.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
