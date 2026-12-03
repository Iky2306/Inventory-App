/**
 * Lark Sheets API — Baca / Tulis Range
 *
 * Semua operasi baca/tulis ke Lark Sheets melalui modul ini.
 * Memakai cache untuk mengurangi beban API Lark.
 */

import { larkFetch } from "./client";
import {
  getCache, setCache, invalidateCache,
  CACHE_KEYS, CACHE_TTL,
} from "./cache";

const SPREADSHEET_TOKEN = process.env.LARK_SPREADSHEET_TOKEN!;
const MASTER_SPREADSHEET_TOKEN =
  process.env.LARK_MASTER_SPREADSHEET_TOKEN || SPREADSHEET_TOKEN;
const SHEET_ID_MONITORING = process.env.LARK_SHEET_ID_MONITORING!;
const SHEET_ID_MASTER = process.env.LARK_SHEET_ID_MASTER!;
const SHEET_ID_USERS = process.env.LARK_SHEET_ID_USERS!;
const SHEET_ID_LOG = process.env.LARK_SHEET_ID_LOG!;

// ============================
// Tipe Data
// ============================

export interface BinlocRow {
  rowIndex: number;       // nomor baris di sheet (untuk update)
  zone: string;
  row: string;
  binloc: string;
  ganjilGenap: string;
  barcode: string;
  sku: string;
  name: string;
  department: string;
  qtyPcs: string;
}

export interface MasterItem {
  department: string;
  barcode: string;
  sku: string;
  name: string;
}

export interface UserRow {
  rowIndex: number;
  username: string;
  passwordHash: string;
  nama: string;
  role: "admin" | "user";
  aktif: boolean;
}

export interface LogRow {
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

// ============================
// Helper: parse cell value
// ============================

function cellStr(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

export function getGanjilGenap(binloc: string): "Ganjil" | "Genap" {
  const num = Number(binloc.trim());
  if (!Number.isNaN(num)) {
    return num % 2 === 0 ? "Genap" : "Ganjil";
  }
  const match = binloc.trim().match(/(\d+)$/);
  if (match) {
    return Number(match[1]) % 2 === 0 ? "Genap" : "Ganjil";
  }
  return "Ganjil";
}

// ============================
// BACA DATA
// ============================

/**
 * Baca semua data DB_Monitoring (dengan cache)
 */
export async function readMonitoring(): Promise<BinlocRow[]> {
  const cached = getCache<BinlocRow[]>(CACHE_KEYS.MONITORING);
  if (cached) return cached;

  const range = `${SHEET_ID_MONITORING}!A3:I10000`;
  const rows = await readRange(range);

  const data: BinlocRow[] = rows
    .map((row, i) => {
      const zone = cellStr(row[0]);
      const rowVal = cellStr(row[1]);
      const binloc = cellStr(row[2]);
      const barcode = cellStr(row[4]);
      const sku = cellStr(row[5]);
      return {
        rowIndex: i + 3, // data mulai baris 3
        zone,
        row: rowVal,
        binloc,
        ganjilGenap: cellStr(row[3]) || (binloc ? getGanjilGenap(binloc) : ""),
        barcode,
        sku,
        name: cellStr(row[6]),
        department: cellStr(row[7]),
        qtyPcs: cellStr(row[8]),
      };
    })
    .filter((r) => (r.zone && r.row && r.binloc) || Boolean(r.sku) || Boolean(r.barcode)); // abaikan baris benar-benar kosong

  setCache(CACHE_KEYS.MONITORING, data, CACHE_TTL.MONITORING);
  return data;
}

/**
 * Baca MasterIN (dengan cache panjang)
 */
export async function readMaster(): Promise<MasterItem[]> {
  const cached = getCache<MasterItem[]>(CACHE_KEYS.MASTER);
  if (cached) return cached;

  const range = `${SHEET_ID_MASTER}!B2:G5000`;
  const rows = await readRange(range, MASTER_SPREADSHEET_TOKEN);

  const data: MasterItem[] = rows
    .map((row) => ({
      department: cellStr(row[0]),
      barcode: cellStr(row[3]),
      sku: cellStr(row[4]),
      name: cellStr(row[5]),
    }))
    .filter((r) => r.barcode || r.sku); // abaikan baris kosong

  setCache(CACHE_KEYS.MASTER, data, CACHE_TTL.MASTER);
  return data;
}

/**
 * Baca tab Users (dengan cache)
 */
export async function readUsers(): Promise<UserRow[]> {
  if (!SHEET_ID_USERS) return [];
  const cached = getCache<UserRow[]>(CACHE_KEYS.USERS);
  if (cached) return cached;

  const range = `${SHEET_ID_USERS}!A3:E1000`;
  const rows = await readRange(range);

  const data: UserRow[] = rows
    .map((row, i) => ({
      rowIndex: i + 3,
      username: cellStr(row[0]),
      passwordHash: cellStr(row[1]),
      nama: cellStr(row[2]),
      role: (cellStr(row[3]) || "user") as "admin" | "user",
      aktif: cellStr(row[4]).toUpperCase() === "TRUE",
    }))
    .filter((r) => r.username);

  setCache(CACHE_KEYS.USERS, data, CACHE_TTL.USERS);
  return data;
}

/**
 * Tambah user baru ke tab Users
 */
export async function appendUser(user: {
  username: string;
  passwordHash: string;
  nama: string;
  role: "admin" | "user";
  aktif: boolean;
}): Promise<void> {
  if (!SHEET_ID_USERS) {
    throw new Error("LARK_SHEET_ID_USERS belum dikonfigurasi di .env.local");
  }
  await appendAfterRow(SHEET_ID_USERS, "E", 3, [
    [user.username, user.passwordHash, user.nama, user.role, user.aktif ? "TRUE" : "FALSE"],
  ]);
  invalidateCache(CACHE_KEYS.USERS);
}

/**
 * Update data user di tab Users
 */
export async function updateUserRow(
  rowIndex: number,
  user: {
    username: string;
    passwordHash: string;
    nama: string;
    role: "admin" | "user";
    aktif: boolean;
  }
): Promise<void> {
  if (!SHEET_ID_USERS) {
    throw new Error("LARK_SHEET_ID_USERS belum dikonfigurasi di .env.local");
  }
  const range = `${SHEET_ID_USERS}!A${rowIndex}:E${rowIndex}`;
  await writeRange(range, [
    [user.username, user.passwordHash, user.nama, user.role, user.aktif ? "TRUE" : "FALSE"],
  ]);
  invalidateCache(CACHE_KEYS.USERS);
}

/**
 * Baca tab Log (aman jika LARK_SHEET_ID_LOG belum diisi)
 */
export async function readLogs(): Promise<LogRow[]> {
  if (!SHEET_ID_LOG) return [];
  const range = `${SHEET_ID_LOG}!A3:I5000`;
  const rows = await readRange(range);

  return rows
    .map((row) => ({
      waktu: cellStr(row[0]),
      username: cellStr(row[1]),
      aksi: cellStr(row[2]),
      lokasiAsal: cellStr(row[3]),
      lokasiTujuan: cellStr(row[4]),
      skuLama: cellStr(row[5]),
      skuBaru: cellStr(row[6]),
      qtyLama: cellStr(row[7]),
      qtyBaru: cellStr(row[8]),
    }))
    .filter((r) => r.waktu || r.aksi)
    .reverse();
}

// ============================
// TULIS DATA
// ============================

/**
 * Tulis data ke baris tertentu di DB_Monitoring (kolom D:I)
 */
export async function writeMonitoringRow(
  rowIndex: number,
  data: {
    ganjilGenap: string;
    barcode: string;
    sku: string;
    name: string;
    department: string;
    qtyPcs: string;
  }
): Promise<void> {
  const range = `${SHEET_ID_MONITORING}!D${rowIndex}:I${rowIndex}`;
  await writeRange(range, [
    [data.ganjilGenap, data.barcode, data.sku, data.name, data.department, data.qtyPcs],
  ]);
  invalidateCache(CACHE_KEYS.MONITORING);
}

/**
 * Tulis seluruh kolom A:I di baris tertentu (termasuk Zone, Row, Bin Loc, Ganjil/Genap)
 */
export async function writeFullMonitoringRow(
  rowIndex: number,
  data: {
    zone: string;
    row: string;
    binloc: string;
    ganjilGenap: string;
    barcode: string;
    sku: string;
    name: string;
    department: string;
    qtyPcs: string;
  }
): Promise<void> {
  const range = `${SHEET_ID_MONITORING}!A${rowIndex}:I${rowIndex}`;
  await writeRange(range, [
    [
      data.zone,
      data.row,
      data.binloc,
      data.ganjilGenap,
      data.barcode,
      data.sku,
      data.name,
      data.department,
      data.qtyPcs,
    ],
  ]);
  invalidateCache(CACHE_KEYS.MONITORING);
}

/**
 * Kosongkan kolom E:I di baris tertentu (atau A:I jika clearLocation = true)
 */
export async function clearMonitoringRow(
  rowIndex: number,
  clearLocation = false
): Promise<void> {
  if (clearLocation) {
    const range = `${SHEET_ID_MONITORING}!A${rowIndex}:I${rowIndex}`;
    await writeRange(range, [["", "", "", "", "", "", "", "", ""]]);
  } else {
    const range = `${SHEET_ID_MONITORING}!E${rowIndex}:I${rowIndex}`;
    await writeRange(range, [["", "", "", "", ""]]);
  }
  invalidateCache(CACHE_KEYS.MONITORING);
}

/**
 * Tambah baris baru di DB_Monitoring (binloc baru, selalu mulai baris 3+)
 */
export async function appendMonitoringRow(data: {
  zone: string;
  row: string;
  binloc: string;
  ganjilGenap: string;
  barcode: string;
  sku: string;
  name: string;
  department: string;
  qtyPcs: string;
}): Promise<void> {
  await appendAfterRow(SHEET_ID_MONITORING, "I", 3, [
    [
      data.zone,
      data.row,
      data.binloc,
      data.ganjilGenap,
      data.barcode,
      data.sku,
      data.name,
      data.department,
      data.qtyPcs,
    ],
  ]);
  invalidateCache(CACHE_KEYS.MONITORING);
}

/**
 * Tambah baris log (aman jika LARK_SHEET_ID_LOG belum diisi, selalu mulai baris 3+)
 */
export async function appendLog(log: {
  waktu: string;
  username: string;
  aksi: string;
  lokasiAsal: string;
  lokasiTujuan: string;
  skuLama: string;
  skuBaru: string;
  qtyLama: string;
  qtyBaru: string;
}): Promise<void> {
  if (!SHEET_ID_LOG) return;
  await appendAfterRow(SHEET_ID_LOG, "I", 3, [
    [log.waktu, log.username, log.aksi, log.lokasiAsal, log.lokasiTujuan, log.skuLama, log.skuBaru, log.qtyLama, log.qtyBaru],
  ]);
}

// ============================
// Low-level Lark API calls
// ============================

/**
 * Baca range dari spreadsheet
 */
async function readRange(
  range: string,
  spreadsheetToken: string = SPREADSHEET_TOKEN
): Promise<unknown[][]> {
  const encodedRange = encodeURIComponent(range);
  const res = await larkFetch(
    `/sheets/v2/spreadsheets/${spreadsheetToken}/values/${encodedRange}?valueRenderOption=ToString`
  );

  const json = await res.json();

  if (json.code !== 0) {
    throw new Error(`Lark readRange error: ${json.msg} (code ${json.code})`);
  }

  return json.data?.valueRange?.values || [];
}

/**
 * Tulis ke range tertentu (overwrite)
 */
async function writeRange(range: string, values: unknown[][]): Promise<void> {
  const res = await larkFetch(
    `/sheets/v2/spreadsheets/${SPREADSHEET_TOKEN}/values`,
    {
      method: "PUT",
      body: JSON.stringify({
        valueRange: {
          range,
          values,
        },
      }),
    }
  );

  const json = await res.json();

  if (json.code !== 0) {
    throw new Error(`Lark writeRange error: ${json.msg} (code ${json.code})`);
  }
}

/**
 * Append baris mulai dari startRow (menghindari baris kosong di atas header)
 */
async function appendAfterRow(
  sheetId: string,
  lastCol: string,
  startRow: number,
  values: unknown[][]
): Promise<void> {
  const existing = await readRange(`${sheetId}!A${startRow}:A10000`);
  let lastFilledOffset = -1;
  for (let i = 0; i < existing.length; i++) {
    if (existing[i] && existing[i][0] !== null && existing[i][0] !== undefined && String(existing[i][0]).trim() !== "") {
      lastFilledOffset = i;
    }
  }
  const targetStart = startRow + lastFilledOffset + 1;
  const targetEnd = targetStart + values.length - 1;
  await writeRange(`${sheetId}!A${targetStart}:${lastCol}${targetEnd}`, values);
}

