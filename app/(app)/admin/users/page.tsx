"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Users, UserPlus, Info, Loader2, KeyRound } from "lucide-react";
import { toast } from "sonner";

interface UserItem {
  username: string;
  nama: string;
  role: "admin" | "user";
  aktif: boolean;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);

  // Tambah user form
  const [username, setUsername] = useState("");
  const [nama, setNama] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "user">("user");
  const [submitting, setSubmitting] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/users");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat user");
      setConfigured(Boolean(json.configured));
      setUsers(json.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, nama, password, role }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menambah user");
      toast.success(json.message);
      setUsername("");
      setNama("");
      setPassword("");
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAktif = async (u: UserItem) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u.username, aktif: !u.aktif }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast.success(json.message);
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal update user");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      setSubmitting(true);
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: resetTarget, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast.success(`Password "${resetTarget}" direset`);
      setResetTarget(null);
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal reset password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Admin: Kelola User</h2>
        <p className="text-sm text-ink-muted">
          Tambah user baru, aktif/nonaktifkan akun, atau reset password
        </p>
      </div>

      {!configured && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
          <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Tab Users belum terhubung</p>
            <p className="mt-0.5">
              Buat tab <code>Users</code> di Lark Sheets (kolom: <code>username</code>,{" "}
              <code>password_hash</code>, <code>nama</code>, <code>role</code>, <code>aktif</code>) lalu isi{" "}
              <code>LARK_SHEET_ID_USERS</code> di <code>.env.local</code>.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Tambah User */}
        <form onSubmit={handleCreate} className="card space-y-4">
          <h3 className="font-bold text-ink flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-brand-700" />
            Tambah User Baru
          </h3>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="cth: rina"
              className="input-field text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Nama Tampilan
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="cth: Rina Gudang"
              className="input-field text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 4 karakter"
              className="input-field text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "admin" | "user")}
              className="input-field text-sm"
            >
              <option value="user">User (Operator)</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting || !configured}
            className="btn-primary w-full gap-2"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan User
          </button>
        </form>

        {/* Daftar User */}
        <div className="lg:col-span-2 card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-700" />
            <h3 className="font-bold text-ink">Daftar User ({users.length})</h3>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-ink-muted">Memuat...</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              Belum ada user terdaftar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-brand-100 text-brand-700 border-b border-line">
                  <tr>
                    <th className="px-4 py-2.5 font-bold">Username</th>
                    <th className="px-4 py-2.5 font-bold">Nama</th>
                    <th className="px-4 py-2.5 font-bold">Role</th>
                    <th className="px-4 py-2.5 font-bold">Status</th>
                    <th className="px-4 py-2.5 font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.username} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-2.5 font-mono font-semibold">{u.username}</td>
                      <td className="px-4 py-2.5">{u.nama}</td>
                      <td className="px-4 py-2.5 uppercase text-xs font-bold">{u.role}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.aktif
                              ? "bg-brand-100 text-brand-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {u.aktif ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleAktif(u)}
                          className="text-xs font-semibold text-brand-700 hover:underline"
                        >
                          {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetTarget(u.username)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Reset
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <form onSubmit={handleResetPassword} className="card w-full max-w-sm space-y-4">
            <h3 className="text-lg font-bold text-ink">
              Reset Password — {resetTarget}
            </h3>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password baru (min 4 karakter)"
              className="input-field"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="btn-secondary"
              >
                Batal
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                Simpan Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

