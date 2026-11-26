import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { appendUser, readUsers, updateUserRow } from "@/lib/lark/sheets";
import { CACHE_KEYS, invalidateCache } from "@/lib/lark/cache";

const createUserSchema = z.object({
  username: z.string().trim().toLowerCase().min(3, "Username minimal 3 karakter"),
  password: z.string().min(4, "Password minimal 4 karakter"),
  nama: z.string().trim().min(1, "Nama wajib diisi"),
  role: z.enum(["admin", "user"]),
});

const patchUserSchema = z.object({
  username: z.string().trim().toLowerCase().min(1),
  nama: z.string().trim().min(1).optional(),
  role: z.enum(["admin", "user"]).optional(),
  aktif: z.boolean().optional(),
  newPassword: z.string().min(4, "Password baru minimal 4 karakter").optional(),
});

export async function GET() {
  try {
    const configured = Boolean(process.env.LARK_SHEET_ID_USERS);
    if (!configured) {
      return NextResponse.json({ configured: false, data: [] });
    }
    invalidateCache(CACHE_KEYS.USERS);
    const users = await readUsers();
    return NextResponse.json({
      configured: true,
      data: users.map((u) => ({
        username: u.username,
        nama: u.nama,
        role: u.role,
        aktif: u.aktif,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat user" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const users = await readUsers();
    if (users.some((u) => u.username.toLowerCase() === parsed.data.username)) {
      return NextResponse.json(
        { error: `Username "${parsed.data.username}" sudah ada` },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    await appendUser({
      username: parsed.data.username,
      passwordHash,
      nama: parsed.data.nama,
      role: parsed.data.role,
      aktif: true,
    });

    return NextResponse.json({
      message: `User "${parsed.data.username}" berhasil ditambahkan`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menambah user" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    invalidateCache(CACHE_KEYS.USERS);
    const users = await readUsers();
    const target = users.find((u) => u.username.toLowerCase() === parsed.data.username);
    if (!target) {
      return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
    }

    const passwordHash = parsed.data.newPassword
      ? await bcrypt.hash(parsed.data.newPassword, 10)
      : target.passwordHash;

    await updateUserRow(target.rowIndex, {
      username: target.username,
      passwordHash,
      nama: parsed.data.nama ?? target.nama,
      role: parsed.data.role ?? target.role,
      aktif: parsed.data.aktif ?? target.aktif,
    });

    return NextResponse.json({
      message: `User "${target.username}" berhasil diperbarui`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal mengubah user" },
      { status: 500 }
    );
  }
}

