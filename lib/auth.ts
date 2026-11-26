import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { readUsers } from "@/lib/lark/sheets";
import { CACHE_KEYS, invalidateCache } from "@/lib/lark/cache";

declare module "next-auth" {
  interface User {
    username: string;
    nama: string;
    role: "admin" | "user";
  }
  interface Session {
    user: {
      username: string;
      nama: string;
      role: "admin" | "user";
    };
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const username = String(credentials?.username || "")
          .trim()
          .toLowerCase();
        const password = String(credentials?.password || "");

        if (!username || !password) return null;

        // Baca ulang agar status aktif=FALSE langsung memblokir user
        invalidateCache(CACHE_KEYS.USERS);
        const users = await readUsers();
        const user = users.find(
          (u) => u.username.toLowerCase() === username
        );

        if (!user || !user.aktif) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.username,
          username: user.username,
          nama: user.nama || user.username,
          role: user.role === "admin" ? "admin" : "user",
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 12 * 60 * 60, // 12 jam
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.username = user.username;
        token.nama = user.nama;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user = {
        username: String(token.username || ""),
        nama: String(token.nama || ""),
        role: token.role === "admin" ? "admin" : "user",
      } as typeof session.user;
      return session;
    },
  },
});

