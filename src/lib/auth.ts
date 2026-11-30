import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { userQueries } from "./db";
import bcrypt from "bcryptjs";

/**
 * Secret tunggal untuk Auth.js DAN middleware proxy.
 * Nilai ini dipakai menandatangani/membaca JWT, jadi harus identik di kedua
 * tempat. Dipusatkan di sini agar tidak pernah berbeda.
 *
 * Prioritas: AUTH_SECRET (konvensi Auth.js v5) → NEXTAUTH_SECRET (v4).
 */
export const AUTH_SECRET = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";

/** Kolom tambahan yang kita simpan pada sesi (dari tabel `users`). */
interface AppUserFields {
  id: string;
  role: string;
}

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & AppUserFields;
  }
  /** User yang dikembalikan `authorize()`. */
  interface User extends AppUserFields {
    name?: string | null;
    email?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const rawEmail = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase() : "";
        const rawPassword = typeof credentials?.password === "string" ? credentials.password : "";
        if (!rawEmail || !rawPassword) return null;
        const user = await userQueries.findByEmail(rawEmail);
        if (!user) return null;
        const isValid = await bcrypt.compare(rawPassword, user.password);
        if (!isValid) return null;
        return {
          id: user.id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = token.role ?? "user";
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  /**
   * Secret dipakai untuk menandatangani JWT. `proxy.ts` membaca token dengan
   * secret yang HARUS sama, jadi nilainya dipusatkan di satu konstanta ini.
   * AUTH_SECRET diutamakan agar selaras dengan konvensi Auth.js v5.
   */
  secret: AUTH_SECRET,
  /**
   * Di belakang reverse proxy (Jelastic/DewaCloud, Nginx, Docker) Auth.js
   * menerima header Host dari proxy. Tanpa ini Auth.js melempar
   * `UntrustedHost` dan /api/auth/session balas 500.
   */
  trustHost: true,
});
