import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { orderQueries } from "@/lib/db";
import { deleteUpload } from "@/lib/upload-storage";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ order_id: string }> }
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { order_id } = await params;
  if (!order_id) {
    return NextResponse.json({ message: "Missing order_id" }, { status: 400 });
  }

  try {
    const existing = await orderQueries.findByOrderId(order_id);
    await orderQueries.delete(order_id);

    if (existing?.payment_proof) {
      await deleteUpload(existing.payment_proof, "bukti");
    }
    if (existing?.result_image && !/^https?:\/\//i.test(existing.result_image) && !existing.result_image.startsWith("/")) {
      await deleteUpload(existing.result_image, "hasil");
    }

    return NextResponse.json({ message: "Pesanan berhasil dihapus", order_id });
  } catch (error) {
    console.error("Delete order error:", error);
    return NextResponse.json({ message: "Gagal menghapus pesanan" }, { status: 500 });
  }
}
