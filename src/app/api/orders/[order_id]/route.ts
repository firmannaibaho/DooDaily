import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { orderQueries } from "@/lib/db";

/**
 * GET: Ambil satu pesanan berdasarkan `order_id` pada path.
 *
 * KENAPA ADA:
 * Sebelumnya `/order-success` membaca nama, total, dan metode bayar dari query
 * string. Data itu bisa diubah siapa saja sehingga halaman sukses dapat dipalsukan.
 * Endpoint ini menjadikan server sebagai sumber kebenaran: halaman sukses cukup
 * mengirim `order_id`, sisanya diambil dari database.
 *
 * ATURAN AKSES:
 *   Admin   → boleh melihat semua pesanan.
 *   User    → hanya pesanan miliknya sendiri (user_id cocok).
 *   Lainnya → 404, bukan 403. Alasannya: 403 pada order_id yang ada akan
 *             membocorkan bahwa ID tersebut valid. 404 tidak membocorkan apa pun.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ order_id: string }> }
) {
  const { order_id } = await params;

  if (!order_id) {
    return NextResponse.json({ message: "order_id wajib diisi" }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { message: "Silakan login untuk melihat pesanan." },
      { status: 401 }
    );
  }

  const sessionUser = session.user as { id?: string; role?: string | null };
  const isAdmin = sessionUser.role === "admin";
  const userId = Number(sessionUser.id);

  const order = await orderQueries.findByOrderId(order_id);
  if (!order) {
    return NextResponse.json({ message: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  // Selain admin, hanya pemilik pesanan yang boleh melihat.
  if (!isAdmin && Number(order.user_id) !== userId) {
    return NextResponse.json({ message: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ order_id: string }> }
) {
  const session = await auth();
  const patchUser = session?.user as { role?: string | null } | undefined;
  if (!session?.user || patchUser?.role !== "admin") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { order_id: paramOrderId } = await params;
  const data = (await request.json().catch(() => null)) as {
    order_id?: string;
    status?: string;
    result_image?: string;
    admin_notes?: string;
  } | null;

  if (!data) {
    return NextResponse.json({ message: "Body JSON tidak valid" }, { status: 400 });
  }

  const order_id = (paramOrderId || data.order_id || "").trim();
  if (!order_id) {
    return NextResponse.json({ message: "Missing order_id" }, { status: 400 });
  }

  const existing = await orderQueries.findByOrderId(order_id);
  if (!existing) {
    return NextResponse.json({ message: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  const { status, result_image, admin_notes } = data;

  // Update status jika dikirim
  if (status !== undefined) {
    const validStatuses = ["pending", "confirmed", "processing", "shipped", "done", "cancelled"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ message: "Invalid status" }, { status: 400 });
    }
    await orderQueries.updateStatus(status, order_id);
  }

  // Update foto hasil custom / catatan admin tanpa menimpa field yang tidak dikirim
  const nextResultImage =
    result_image !== undefined ? String(result_image).trim() : existing.result_image ?? "";
  const nextAdminNotes =
    admin_notes !== undefined ? String(admin_notes).trim() : existing.admin_notes ?? "";

  if (result_image !== undefined || admin_notes !== undefined) {
    await orderQueries.updateResult(order_id, nextResultImage, nextAdminNotes);
  }

  return NextResponse.json({
    message: "Pesanan berhasil diperbarui",
    order_id,
    status: status ?? existing.status,
    result_image: nextResultImage,
    admin_notes: nextAdminNotes,
  });
}
