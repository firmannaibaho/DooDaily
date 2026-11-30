import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { userQueries } from "@/lib/db";

/**
 * GET /api/seed — Membuat akun admin awal jika belum ada.
 *
 * Di produksi, endpoint ini dikunci menggunakan `SEED_SECRET` (header `x-seed-secret`
 * atau query `?secret=`). Jika `SEED_SECRET` tidak disetel di produksi, endpoint
 * otomatis dinonaktifkan agar tidak bisa diakses publik.
 */
export async function GET(request: Request) {
  const isProd = process.env.NODE_ENV === "production";
  const expectedSecret = process.env.SEED_SECRET?.trim() || "";

  if (isProd) {
    if (!expectedSecret) {
      return NextResponse.json(
        { message: "Endpoint seed dinonaktifkan di produksi." },
        { status: 403 }
      );
    }
    const urlSecret = new URL(request.url).searchParams.get("secret")?.trim() || "";
    const headerSecret = request.headers.get("x-seed-secret")?.trim() || "";
    if (urlSecret !== expectedSecret && headerSecret !== expectedSecret) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
  }

  try {
    const adminEmail = (process.env.ADMIN_SEED_EMAIL?.trim() || "admin@doodaily.com").toLowerCase();
    const adminPassword =
      process.env.ADMIN_SEED_PASSWORD?.trim() || (isProd ? "" : "doodaily123");

    if (!adminPassword || adminPassword.length < 8) {
      return NextResponse.json(
        { message: "Setel ADMIN_SEED_PASSWORD (minimal 8 karakter) terlebih dahulu." },
        { status: 400 }
      );
    }

    const existing = await userQueries.findByEmail(adminEmail);

    if (existing) {
      return NextResponse.json({
        message: "Admin sudah ada",
        email: adminEmail,
      });
    }

    const hashed = await bcrypt.hash(adminPassword, 10);
    await userQueries.create("Admin Doodaily", adminEmail, hashed, "admin");

    return NextResponse.json({
      message: "Admin berhasil dibuat!",
      email: adminEmail,
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { message: "Error seeding database" },
      { status: 500 }
    );
  }
}
