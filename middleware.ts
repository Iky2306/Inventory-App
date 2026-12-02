import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = Boolean(req.auth);
  const role = req.auth?.user?.role;

  // Halaman publik
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname === "/cari" ||
    pathname.startsWith("/cari/") ||
    pathname.startsWith("/api/sku/")
  ) {
    if (pathname.startsWith("/login") && isLoggedIn) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // Izinkan test-lark untuk diagnostik jika diperlukan
  if (pathname.startsWith("/api/test-lark")) {
    return NextResponse.next();
  }

  // Proteksi API
  if (pathname.startsWith("/api/")) {
    if (!isLoggedIn) {
      return NextResponse.json({ error: "Belum login" }, { status: 401 });
    }
    if (pathname.startsWith("/api/admin/") && role !== "admin") {
      return NextResponse.json({ error: "Akses khusus Admin" }, { status: 403 });
    }
    return NextResponse.next();
  }

  // Proteksi halaman aplikasi
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$).*)"],
};

