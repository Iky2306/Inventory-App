import { z } from "zod";

const locString = (label: string) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(30, `${label} terlalu panjang`);

export const lokasiSchema = z.object({
  zone: locString("Zone"),
  row: locString("Row"),
  binloc: locString("Bin Loc"),
});

export const isiBinlocSchema = lokasiSchema.extend({
  barcode: z.string().trim().max(100).optional().default(""),
  sku: z.string().trim().min(1, "SKU wajib diisi").max(100),
  name: z.string().trim().min(1, "Nama barang wajib diisi").max(250),
  department: z.string().trim().max(150).optional().default(""),
  qtyPcs: z
    .string()
    .trim()
    .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0), {
      message: "Qty harus berupa angka 0 atau lebih",
    })
    .optional()
    .default("0"),
  konfirmasi: z.boolean().optional().default(false),
  mode: z.enum(["auto", "merge", "replace"]).optional().default("auto"),
  expectedSku: z.string().trim().optional(),
});

export const pindahBinlocSchema = z.object({
  asal: lokasiSchema,
  tujuan: lokasiSchema,
  sku: z.string().trim().optional(),
  konfirmasi: z.boolean().optional().default(false),
  tujuanMode: z.enum(["auto", "merge", "replace"]).optional().default("auto"),
  expectedAsalSku: z.string().trim().optional(),
  expectedTujuanSku: z.string().trim().optional(),
});

export const ubahQtySchema = lokasiSchema.extend({
  sku: z.string().trim().optional(),
  qtyPcs: z
    .string()
    .trim()
    .min(1, "Qty wajib diisi")
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, {
      message: "Qty harus berupa angka 0 atau lebih",
    }),
  expectedQty: z.string().trim().optional(),
});

export const kosongkanSchema = lokasiSchema.extend({
  sku: z.string().trim().optional(),
  expectedSku: z.string().trim().optional(),
});

