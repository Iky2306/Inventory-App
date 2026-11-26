import React from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: "default" | "green" | "gray" | "amber";
  icon?: React.ReactNode;
}

const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "bg-white border-line",
  green: "bg-brand-100 border-brand-500/40",
  gray: "bg-gray-50 border-gray-300",
  amber: "bg-amber-50 border-amber-300",
};

export function StatCard({
  label,
  value,
  sublabel,
  tone = "default",
  icon,
}: StatCardProps) {
  return (
    <div className={cn("card border p-5 flex items-start justify-between gap-3", toneClasses[tone])}>
      <div>
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        <p className="text-2xl sm:text-3xl font-bold text-ink mt-1">{value}</p>
        {sublabel && <p className="text-xs text-ink-muted mt-1">{sublabel}</p>}
      </div>
      {icon && (
        <div className="p-2.5 rounded-xl bg-white/80 border border-line text-brand-700 shrink-0">
          {icon}
        </div>
      )}
    </div>
  );
}

