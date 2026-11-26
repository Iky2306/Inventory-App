"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export interface OccupancyPoint {
  zoneId: string;
  rowId?: string;
  label: string;
  total: number;
  terisi: number;
  kosong: number;
  persen: number;
}

interface OccupancyChartProps {
  perZone: OccupancyPoint[];
  perRow: OccupancyPoint[];
}

export function OccupancyChart({ perZone, perRow }: OccupancyChartProps) {
  const [selectedZone, setSelectedZone] = useState<string>("ALL");

  const chartData = useMemo(() => {
    if (selectedZone === "ALL") return perZone;
    return perRow.filter((r) => r.zoneId === selectedZone);
  }, [selectedZone, perZone, perRow]);

  return (
    <div className="card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-ink">
            {selectedZone === "ALL"
              ? "Okupansi per Zone"
              : `Okupansi per Row — Zone ${selectedZone}`}
          </h3>
          <p className="text-xs text-ink-muted">
            Perbandingan binloc terisi vs kosong
          </p>
        </div>

        <select
          value={selectedZone}
          onChange={(e) => setSelectedZone(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-700"
        >
          <option value="ALL">Semua Zone</option>
          {perZone.map((z) => (
            <option key={z.zoneId} value={z.zoneId}>
              {z.label} ({z.persen}%)
            </option>
          ))}
        </select>
      </div>

      {chartData.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-sm text-ink-muted">
          Belum ada data binloc untuk ditampilkan.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#4B5563" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#4B5563" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "0.75rem",
                  borderColor: "#D1E7D8",
                  fontSize: "13px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="terisi"
                name="Terisi"
                stackId="a"
                fill="#15803D"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="kosong"
                name="Kosong"
                stackId="a"
                fill="#BBF7D0"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

