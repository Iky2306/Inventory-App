import React from "react";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  variant: "terisi" | "kosong" | "tanpa-binloc" | "ganjil" | "genap" | "multi";
  label: string;
}

const styles: Record<StatusBadgeProps["variant"], string> = {
  terisi: "bg-brand-100 text-brand-700 border-brand-500/40",
  kosong: "bg-gray-100 text-gray-600 border-gray-300",
  "tanpa-binloc": "bg-amber-100 text-amber-800 border-amber-300",
  multi: "bg-brand-100 text-brand-700 border-brand-700/40",
  ganjil: "bg-emerald-50 text-emerald-700 border-emerald-200",
  genap: "bg-teal-50 text-teal-700 border-teal-200",
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap",
        styles[variant]
      )}
    >
      {label}
    </span>
  );
}

