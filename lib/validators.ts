import { z } from "zod";

const locString = (label: string) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(30, `${label} terlalu panjang`);

export const lokasiSchema = z.object({
  zone: locString("Zone"),
  row: locString("Row"),
  binloc: locString("Bin Loc"),
});

export const isiBinlocSchema = z
  .object({
    zone: z.string().trim().max(30).optional().default(""),
    row: z.string().trim().max(30).optional().default(""),
    binloc: z.string().trim().max(30).optional().default(""),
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
    sourceRowIndex: z.number().int().min(3).optional(),
  })
  .superRefine((data, ctx) => {
    const hasRow = Boolean(data.row);
    const hasBinloc = Boolean(data.binloc);
    if (hasRow !== hasBinloc) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Row dan Bin Loc harus diisi bersamaan atau dikosongkan bersamaan",
      });
    }
    if (hasRow && hasBinloc && !data.zone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Zone wajib diisi jika Row & Bin Loc diisi",
      });
    }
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

export const ubahQtySchema = z.object({
  zone: z.string().trim().max(30).optional().default(""),
  row: z.string().trim().max(30).optional().default(""),
  binloc: z.string().trim().max(30).optional().default(""),
  rowIndex: z.number().int().min(3).optional(),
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

export const kosongkanSchema = z.object({
  zone: z.string().trim().max(30).optional().default(""),
  row: z.string().trim().max(30).optional().default(""),
  binloc: z.string().trim().max(30).optional().default(""),
  rowIndex: z.number().int().min(3).optional(),
  sku: z.string().trim().optional(),
  expectedSku: z.string().trim().optional(),
});

