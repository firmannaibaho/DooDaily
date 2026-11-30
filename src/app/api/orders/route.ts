import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { keychainQueries, orderQueries } from "@/lib/db";
import { QR_ITEM_PRICE, type QrMode } from "@/lib/keychain-types";
import { getProductById } from "@/lib/products";

const CUSTOM_PRODUCT_ID = 9001;
const CUSTOM_BASE_PRICE = 10000;
const VALID_PAYMENT_METHODS = new Set(["qris", "transfer", "cod"]);
const MAX_ITEMS_PER_ORDER = 50;
const MAX_QTY_PER_ITEM = 99;

function generateOrderId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `DDL-${ts}-${rand}`;
}

interface RawOrderItem {
  productId?: unknown;
  name?: unknown;
  price?: unknown;
  quantity?: unknown;
  image?: unknown;
  customizations?: unknown;
}

/**
 * Validasi & hitung ulang harga item di sisi server agar nominal pembayaran
 * tidak bisa dimanipulasi dari client.
 */
function sanitizeAndPriceItems(rawItems: unknown, qrMode: QrMode) {
  let parsed: unknown = rawItems;
  if (typeof rawItems === "string") {
    try {
      parsed = JSON.parse(rawItems);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > MAX_ITEMS_PER_ORDER) {
    return null;
  }

  const useQr = qrMode !== "none";
  const sanitized = [];
  let subtotal = 0;

  for (const entry of parsed as RawOrderItem[]) {
    if (!entry || typeof entry !== "object") return null;

    const qty = Math.floor(Number(entry.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) return null;

    const productId = Number(entry.productId);
    const catalogProduct = Number.isFinite(productId) ? getProductById(productId) : undefined;

    let basePrice: number;
    let name: string;
    if (catalogProduct) {
      basePrice = catalogProduct.price;
      name = catalogProduct.name;
    } else if (productId === CUSTOM_PRODUCT_ID) {
      basePrice = CUSTOM_BASE_PRICE;
      name =
        typeof entry.name === "string" && entry.name.trim()
          ? entry.name.trim().slice(0, 120)
          : "Custom Keychain (Request)";
    } else {
      return null;
    }

    const unitPrice = useQr ? Math.max(basePrice, QR_ITEM_PRICE) : basePrice;
    const image =
      typeof entry.image === "string" && entry.image.trim()
        ? entry.image.trim().slice(0, 500)
        : catalogProduct?.images[0] ?? "/logo.jpg";
    const customizations = Array.isArray(entry.customizations)
      ? entry.customizations
          .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
          .slice(0, 12)
          .map((c) => c.trim().slice(0, 500))
      : undefined;

    sanitized.push({
      productId: catalogProduct ? catalogProduct.id : CUSTOM_PRODUCT_ID,
      name,
      price: unitPrice,
      quantity: qty,
      image,
      ...(customizations && customizations.length > 0 ? { customizations } : {}),
    });

    subtotal += unitPrice * qty;
  }

  return { items: sanitized, subtotal };
}

/**
 * GET: Return orders.
 *   Admin → all orders.
 *   User → their orders.
 *   Not logged in → 401.
 */
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ message: "Unauthenticated" }, { status: 401 });
  }

  if (session.user.role === "admin") {
    const orders = await orderQueries.findAll();
    return NextResponse.json({ orders });
  }

  const orders = await orderQueries.findByUserId(Number(session.user.id));
  return NextResponse.json({ orders });
}

/**
 * POST: Create a new order.
 *
 * WAJIB LOGIN. Guest checkout sudah dihapus sejak fitur "checkout butuh akun"
 * agar setiap pesanan punya pemilik yang jelas dan bisa dilacak di /my-orders.
 * Pengecekan di sini tidak bisa dilewati dari UI karena berjalan di server.
 */
export async function POST(request: Request) {
  const session = await auth();

  // Belum login → tolak. Jangan lanjut dengan user_id null.
  if (!session?.user) {
    return NextResponse.json(
      { message: "Silakan login atau daftar dulu sebelum checkout." },
      { status: 401 }
    );
  }

  // Cegah role admin membuat transaksi / checkout
  if (session.user.role === "admin") {
    return NextResponse.json(
      { message: "Akun admin tidak diperkenankan melakukan transaksi checkout." },
      { status: 403 }
    );
  }

  const data = (await request.json().catch(() => null)) as {
    customer_name?: unknown;
    email?: unknown;
    phone?: unknown;
    address?: unknown;
    city?: unknown;
    notes?: unknown;
    payment_method?: unknown;
    items_json?: unknown;
    qr_mode?: unknown;
  } | null;

  if (!data) {
    return NextResponse.json({ message: "Body JSON tidak valid." }, { status: 400 });
  }

  const customer_name = typeof data.customer_name === "string" ? data.customer_name.trim().slice(0, 120) : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase().slice(0, 160) : "";
  const phone = typeof data.phone === "string" ? data.phone.trim().slice(0, 40) : "";
  const address = typeof data.address === "string" ? data.address.trim().slice(0, 500) : "";
  const city = typeof data.city === "string" ? data.city.trim().slice(0, 120) : "";
  const notes = typeof data.notes === "string" ? data.notes.trim().slice(0, 500) : "";
  const payment_method = typeof data.payment_method === "string" ? data.payment_method.trim().toLowerCase() : "";

  const qrMode: QrMode =
    data.qr_mode === "per_unit" || data.qr_mode === "per_order" ? data.qr_mode : "none";

  if (!customer_name || !email || !phone || !address || !city || !payment_method || !data.items_json) {
    return NextResponse.json({ message: "Missing fields" }, { status: 400 });
  }

  if (!VALID_PAYMENT_METHODS.has(payment_method)) {
    return NextResponse.json({ message: "Metode pembayaran tidak valid." }, { status: 400 });
  }

  const priced = sanitizeAndPriceItems(data.items_json, qrMode);
  if (!priced) {
    return NextResponse.json(
      { message: "Daftar item pesanan tidak valid." },
      { status: 400 }
    );
  }

  const order_id = generateOrderId();
  /**
   * user_id selalu terisi karena guest sudah ditolak di atas.
   * Nilai 0 / NaN menandakan sesi rusak (token tanpa id) → tolak, jangan
   * menyimpan pesanan tanpa pemilik.
   */
  const user_id = Number(session.user.id);
  if (!Number.isFinite(user_id) || user_id <= 0) {
    return NextResponse.json(
      { message: "Sesi tidak valid. Silakan login ulang." },
      { status: 401 }
    );
  }

  const shipping = 0;
  const subtotal = priced.subtotal;
  const total = subtotal + shipping;
  const itemsStr = JSON.stringify(priced.items);

  try {
    await orderQueries.create(
      order_id,
      user_id,
      customer_name,
      email,
      phone,
      address,
      city,
      notes,
      payment_method,
      itemsStr,
      subtotal,
      shipping,
      total
    );

    // Buat tag QR hanya jika pembeli memilih opsi pakai QR.
    let qr_created = false;
    let qr_warning: string | undefined;
    if (qrMode !== "none") {
      try {
        await keychainQueries.createTagsForOrder(order_id, user_id, itemsStr, qrMode);
        qr_created = true;
      } catch (qrErr) {
        console.error("Create keychain QR tags error:", qrErr);
        qr_warning =
          "Pesanan tersimpan, tetapi tag QR belum berhasil dibuat otomatis. Hubungi admin untuk membuatkan QR.";
      }
    }

    return NextResponse.json(
      { order_id, total, qr_created, ...(qr_warning ? { qr_warning } : {}) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      { message: "Failed to create order" },
      { status: 500 }
    );
  }
}
