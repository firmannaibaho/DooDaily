import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { orderQueries } from "@/lib/db";
import {
  saveUpload,
  deleteUpload,
  uploadUrl,
  MAX_IMAGE_BYTES,
} from "@/lib/upload-storage";

/**
 * POST /api/orders/[order_id]/hasil
 * Khusus admin: unggah foto hasil jadi keychain ke Supabase Storage (folder `hasil`)
 * sekaligus simpan catatan admin opsional.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ order_id: string }> }
) {
  const session = await auth();
  const role = (session?.user as { role?: string | null } | undefined)?.role;
  if (!session?.user || role !== "admin") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { order_id } = await params;
  if (!order_id) {
    return NextResponse.json({ message: "order_id wajib diisi." }, { status: 400 });
  }

  const order = await orderQueries.findByOrderId(order_id);
  if (!order) {
    return NextResponse.json({ message: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "Format formulir tidak valid." }, { status: 400 });
  }

  const image = form.get("image");
  const rawNotes = form.get("admin_notes");
  const nextNotes =
    typeof rawNotes === "string" ? rawNotes.trim().slice(0, 500) : order.admin_notes ?? "";

  if (!(image instanceof File) || image.size === 0) {
    return NextResponse.json(
      { message: "Pilih foto hasil jadi terlebih dahulu." },
      { status: 400 }
    );
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ message: "Ukuran gambar maksimal 5 MB." }, { status: 400 });
  }

  let saved: { path: string; url: string };
  try {
    saved = await saveUpload(image, "hasil");
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan gambar hasil.";
    return NextResponse.json({ message }, { status: 400 });
  }

  try {
    const prev = order.result_image ?? "";
    await orderQueries.updateResult(order_id, saved.path, nextNotes);

    if (prev && !/^https?:\/\//i.test(prev) && !prev.startsWith("/")) {
      await deleteUpload(prev, "hasil");
    }

    return NextResponse.json(
      {
        message: "Foto hasil jadi berhasil diunggah.",
        result_image: saved.path,
        result_image_url: uploadUrl(saved.path, "hasil"),
        admin_notes: nextNotes,
      },
      { status: 201 }
    );
  } catch (error) {
    await deleteUpload(saved.path, "hasil");
    console.error("Upload hasil jadi error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan foto hasil jadi." },
      { status: 500 }
    );
  }
}
