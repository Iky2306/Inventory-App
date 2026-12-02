"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Database,
  Search,
  MapPin,
  PackagePlus,
  ArrowRightLeft,
  ClipboardList,
  Users,
  Upload,
  Menu,
  X,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

const mainMenu = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/stok", label: "Data Stok", icon: Database },
  { href: "/cari", label: "Cari SKU", icon: Search },
  { href: "/layout-gudang", label: "Layout", icon: MapPin },
  { href: "/input", label: "Input", icon: PackagePlus },
  { href: "/pindah", label: "Pindah", icon: ArrowRightLeft },
  { href: "/log", label: "Log", icon: ClipboardList },
];

const adminMenu = [
  { href: "/admin/users", label: "Kelola User", icon: Users },
  { href: "/admin/import", label: "Import/Export", icon: Upload },
];

function SidebarContent({
  onNavigate,
  isAdmin,
}: {
  onNavigate?: () => void;
  isAdmin: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-5 border-b border-line flex flex-col items-start gap-2">
        <img
          src="/toko-mama-logo.png"
          alt="Toko Mama"
          className="h-9 w-auto object-contain"
        />
        <div>
          <h1 className="text-sm font-extrabold text-brand-700 leading-tight tracking-wide">
            DC ARGO PANTES
          </h1>
        </div>
      </div>

      {/* Menu utama */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {mainMenu.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-100 text-brand-700 border-l-4 border-brand-700"
                  : "text-ink-muted hover:bg-brand-50 hover:text-ink"
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}

        {/* Separator Admin */}
        {isAdmin && (
          <>
            <div className="pt-4 pb-2 px-3">
              <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                Admin
              </p>
            </div>

            {adminMenu.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-100 text-brand-700 border-l-4 border-brand-700"
                      : "text-ink-muted hover:bg-brand-50 hover:text-ink"
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-line">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-2 text-sm text-ink-muted hover:text-red-600 transition-colors w-full px-3 py-2"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </nav>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const isLoggedIn = status === "authenticated" && Boolean(session);
  const displayName = session?.user?.nama || session?.user?.username || "User";
  const isAdmin = session?.user?.role === "admin";
  const initial = displayName.charAt(0).toUpperCase();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    router.push(`/cari?q=${encodeURIComponent(q)}`);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex flex-col overflow-x-hidden">
        <header className="sticky top-0 z-20 bg-white border-b border-line px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/cari" className="flex items-center gap-2.5">
            <img
              src="/toko-mama-logo.png"
              alt="Toko Mama"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <Link href="/login" className="btn-primary py-2 px-3.5 text-xs sm:text-sm shrink-0">
            Login Staff
          </Link>
        </header>

        <main className="flex-1 min-w-0 p-4 lg:p-6">
          {children}
        </main>
      </div>
    );
  }

  // Layout khusus role "user": gaya aplikasi mobile dengan Bottom Navigation Bar
  if (!isAdmin) {
    const bottomTabs = [
      { href: "/dashboard", label: "Home", icon: LayoutDashboard },
      { href: "/stok", label: "Stok", icon: Database },
      { href: "/input", label: "Input", icon: PackagePlus, primary: true },
      { href: "/pindah", label: "Pindah", icon: ArrowRightLeft },
    ];

    const extraMenus = [
      { href: "/cari", label: "Cari SKU / Barcode", icon: Search },
      { href: "/layout-gudang", label: "Layout Gudang", icon: MapPin },
      { href: "/log", label: "Log Aktivitas", icon: ClipboardList },
    ];

    const isExtraActive = extraMenus.some((m) => pathname === m.href);

    return (
      <div className="min-h-screen flex flex-col overflow-x-hidden bg-brand-50">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-line px-3.5 h-14 flex items-center gap-2.5">
          <Link href="/dashboard" className="shrink-0">
            <img
              src="/toko-mama-logo.png"
              alt="Toko Mama"
              className="h-7 w-auto object-contain"
            />
          </Link>

          <form onSubmit={handleQuickSearch} className="flex-1 min-w-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Cari SKU / Barcode..."
                className="input-field pl-9 py-1.5 text-xs sm:text-sm"
              />
            </div>
          </form>

          <button
            type="button"
            onClick={() => setMoreMenuOpen(true)}
            className="h-8 w-8 rounded-full bg-brand-100 flex items-center justify-center shrink-0"
            title={displayName}
          >
            <span className="text-xs font-bold text-brand-700">{initial}</span>
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0 p-3.5 sm:p-5 pb-24 max-w-3xl w-full mx-auto">
          {children}
        </main>

        {/* Bottom Sheet Menu Lainnya */}
        {moreMenuOpen && (
          <div className="fixed inset-0 z-40">
            <div
              className="fixed inset-0 bg-black/35"
              onClick={() => setMoreMenuOpen(false)}
            />
            <div className="fixed bottom-0 inset-x-0 z-50 bg-white rounded-t-3xl border-t border-line shadow-2xl p-4 pb-6 max-w-lg mx-auto space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-brand-100 flex items-center justify-center">
                    <span className="text-sm font-bold text-brand-700">{initial}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink leading-tight">{displayName}</p>
                    <p className="text-[10px] uppercase font-bold text-brand-700">
                      {session?.user?.role || "user"} · DC ARGO PANTES
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-brand-50 text-ink-muted"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {extraMenus.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                        active
                          ? "bg-brand-100 text-brand-700"
                          : "text-ink hover:bg-brand-50"
                      )}
                    >
                      <item.icon className="h-5 w-5 shrink-0 text-brand-700" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fixed Bottom Navigation */}
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-line">
          <div className="max-w-lg mx-auto h-16 grid grid-cols-5 items-center px-1">
            {bottomTabs.map((tab) => {
              const active = pathname === tab.href;
              if (tab.primary) {
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className="flex flex-col items-center justify-center -mt-3"
                  >
                    <div
                      className={cn(
                        "h-11 w-11 rounded-2xl flex items-center justify-center shadow-md transition-transform active:scale-95",
                        active
                          ? "bg-brand-700 text-white ring-2 ring-brand-500/40"
                          : "bg-brand-700 text-white"
                      )}
                    >
                      <tab.icon className="h-5 w-5" />
                    </div>
                    <span
                      className={cn(
                        "text-[10px] mt-0.5 leading-none",
                        active ? "font-bold text-brand-700" : "font-medium text-ink-muted"
                      )}
                    >
                      {tab.label}
                    </span>
                  </Link>
                );
              }

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors",
                    active ? "text-brand-700" : "text-ink-muted hover:text-ink"
                  )}
                >
                  <tab.icon className={cn("h-5 w-5", active && "stroke-[2.5]")} />
                  <span className={cn("text-[10px] leading-none", active ? "font-bold" : "font-medium")}>
                    {tab.label}
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setMoreMenuOpen(true)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors",
                isExtraActive || moreMenuOpen
                  ? "text-brand-700"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Menu className="h-5 w-5" />
              <span
                className={cn(
                  "text-[10px] leading-none",
                  isExtraActive || moreMenuOpen ? "font-bold" : "font-medium"
                )}
              >
                Menu
              </span>
            </button>
          </div>
        </nav>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex overflow-x-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-line fixed inset-y-0 left-0 z-30">
        <SidebarContent isAdmin={isAdmin} />
      </aside>

      {/* Sidebar Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-64 bg-white z-50 shadow-xl">
            <SidebarContent isAdmin={isAdmin} onNavigate={() => setSidebarOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 lg:ml-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-line px-4 lg:px-6 h-16 flex items-center gap-4">
          {/* Hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl hover:bg-brand-50 text-ink-muted"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search bar */}
          <form onSubmit={handleQuickSearch} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Cari cepat SKU / Barcode..."
                className="input-field pl-10 py-2 text-sm"
              />
            </div>
          </form>

          {/* User info */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="h-8 w-8 rounded-full bg-brand-100 flex items-center justify-center">
              <span className="text-sm font-bold text-brand-700">{initial}</span>
            </div>
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-ink leading-tight">{displayName}</p>
              <p className="text-[10px] uppercase font-bold text-brand-700">
                {session?.user?.role || ""}
              </p>
            </div>
            <ChevronDown className="h-4 w-4 text-ink-muted" />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

