import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { pindahBinlocSchema } from "@/lib/validators";
import {
  BadRequestError,
  ConflictError,
  pindahBinloc,
} from "@/lib/services/stok.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = pindahBinlocSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const session = await auth();
    const result = await pindahBinloc({
      ...parsed.data,
      username: session?.user?.username || "system",
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof BadRequestError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}

