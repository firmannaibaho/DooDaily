"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  ExternalLink,
  Layers,
  MessageSquareHeart,
  Package,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  Truck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { parseOrderItems, type OrderRecord } from "@/lib/order-types";
import { products } from "@/lib/products";
import { cn } from "@/lib/utils";

interface TestimonialSummary {
  id: number;
  is_published: boolean;
}

interface TopProduct {
  name: string;
  image: string;
  pcs: number;
  revenue: number;
}

const STATUS_META: Record<
  string,
  { label: string; pill: string; bar: string; cardBg: string }
> = {
  pending: {
    label: "Menunggu",
    pill: "bg-amber-100 text-amber-800 border-amber-200",
    bar: "bg-amber-400",
    cardBg: "bg-amber-50/70 border-amber-200/80 text-amber-900",
  },
  confirmed: {
    label: "Dikonfirmasi",
    pill: "bg-sky-100 text-sky-800 border-sky-200",
    bar: "bg-sky-500",
    cardBg: "bg-sky-50/70 border-sky-200/80 text-sky-900",
  },
  processing: {
    label: "Diproses",
    pill: "bg-purple-100 text-purple-800 border-purple-200",
    bar: "bg-purple-500",
    cardBg: "bg-purple-50/70 border-purple-200/80 text-purple-900",
  },
  shipped: {
    label: "Dikirim",
    pill: "bg-indigo-100 text-indigo-800 border-indigo-200",
    bar: "bg-indigo-500",
    cardBg: "bg-indigo-50/70 border-indigo-200/80 text-indigo-900",
  },
  done: {
    label: "Selesai",
    pill: "bg-emerald-100 text-emerald-800 border-emerald-200",
    bar: "bg-emerald-500",
    cardBg: "bg-emerald-50/70 border-emerald-200/80 text-emerald-900",
  },
  cancelled: {
    label: "Dibatalkan",
    pill: "bg-rose-100 text-rose-800 border-rose-200",
    bar: "bg-rose-400",
    cardBg: "bg-rose-50/70 border-rose-200/80 text-rose-900",
  },
};

const PAYMENT_LABELS: Record<string, { label: string; color: string }> = {
  qris: { label: "QRIS", color: "bg-brand-orange" },
  transfer: { label: "Transfer Bank", color: "bg-brand-blue" },
  cod: { label: "COD", color: "bg-emerald-500" },
};

function formatRupiah(n: number): string {
  return `Rp ${Math.round(n || 0).toLocaleString("id-ID")}`;
}

export default function AdminDashboard() {
  const { data: session } = useSession();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [testimonialStats, setTestimonialStats] = useState({ published: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [recentFilter, setRecentFilter] = useState<"all" | "pending" | "processing" | "done">("all");

  const fetchDashboardData = useCallback(async () => {
    const [ordersRes, unreadRes, testiRes] = await Promise.all([
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/chat/unread", { cache: "no-store" }).catch(() => null),
      fetch("/api/testimonials", { cache: "no-store" }).catch(() => null),
    ]);

    const ordersData = (await ordersRes.json().catch(() => null)) as {
      orders?: OrderRecord[];
    } | null;

    let nextUnread = 0;
    if (unreadRes?.ok) {
      const unreadData = (await unreadRes.json().catch(() => null)) as {
        count?: number;
      } | null;
      nextUnread = Number(unreadData?.count) || 0;
    }

    let nextTesti = { published: 0, total: 0 };
    if (testiRes?.ok) {
      const testiData = (await testiRes.json().catch(() => null)) as {
        testimonials?: TestimonialSummary[];
      } | null;
      const list = testiData?.testimonials ?? [];
      nextTesti = {
        published: list.filter((t) => t.is_published).length,
        total: list.length,
      };
    }

    return {
      orders: ordersData?.orders ?? [],
      unread: nextUnread,
      testi: nextTesti,
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchDashboardData();
        if (cancelled) return;
        setOrders(res.orders);
        setUnreadChat(res.unread);
        setTestimonialStats(res.testi);
        setLastUpdated(new Date());
      } catch (error) {
        console.error("Failed to fetch admin dashboard:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchDashboardData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetchDashboardData();
      setOrders(res.orders);
      setUnreadChat(res.unread);
      setTestimonialStats(res.testi);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to refresh admin dashboard:", error);
    } finally {
      setRefreshing(false);
    }
  };

  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== "cancelled");
    const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const avgOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

    const statusCounts: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      done: 0,
      cancelled: 0,
    };

    const paymentMap: Record<string, { count: number; total: number }> = {
      qris: { count: 0, total: 0 },
      transfer: { count: 0, total: 0 },
      cod: { count: 0, total: 0 },
    };

    const productMap = new Map<string, TopProduct>();
    let totalPcs = 0;

    for (const order of orders) {
      const st = order.status in statusCounts ? order.status : "pending";
      statusCounts[st] += 1;

      if (order.status === "cancelled") continue;

      const method = (order.payment_method || "qris").toLowerCase();
      if (!paymentMap[method]) paymentMap[method] = { count: 0, total: 0 };
      paymentMap[method].count += 1;
      paymentMap[method].total += Number(order.total || 0);

      const items = parseOrderItems(order.items_json);
      for (const item of items) {
        const qty = Math.max(1, Number(item.quantity) || 1);
        const rev = (Number(item.price) || 0) * qty;
        totalPcs += qty;
        const key = item.name || "Produk Keychain";
        const prev = productMap.get(key);
        if (prev) {
          prev.pcs += qty;
          prev.revenue += rev;
        } else {
          productMap.set(key, {
            name: key,
            image: item.image || "/logo.jpg",
            pcs: qty,
            revenue: rev,
          });
        }
      }
    }

    const topProducts = [...productMap.values()]
      .sort((a, b) => b.pcs - a.pcs || b.revenue - a.revenue)
      .slice(0, 5);

    const completionRate =
      activeOrders.length > 0
        ? Math.round((statusCounts.done / activeOrders.length) * 100)
        : 0;

    const needActionCount =
      statusCounts.pending + statusCounts.confirmed + statusCounts.processing;

    return {
      totalOrders: orders.length,
      activeOrdersCount: activeOrders.length,
      totalRevenue,
      avgOrderValue,
      totalPcs,
      statusCounts,
      completionRate,
      needActionCount,
      paymentMap,
      topProducts,
    };
  }, [orders]);

  const filteredRecentOrders = useMemo(() => {
    const list =
      recentFilter === "all"
        ? orders
        : orders.filter((o) => o.status === recentFilter);
    return list.slice(0, 8);
  }, [orders, recentFilter]);

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center gap-3">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-blue border-t-transparent" />
        <p className="text-sm font-bold text-foreground/50">Memuat ringkasan studio...</p>
      </div>
    );
  }

  const topMaxPcs = analytics.topProducts[0]?.pcs || 1;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl min-h-[85vh] space-y-7">
      {/* ── HERO BANNER ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-blue via-[#3B68A8] to-[#264675] p-6 md:p-8 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-brand-orange/25 blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-bold tracking-wide border border-white/15">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Doodaily Studio Manager
              {lastUpdated && (
                <span className="text-white/70 font-medium">
                  · Diperbarui{" "}
                  {lastUpdated.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl md:text-4xl text-white leading-tight">
              Halo, {session?.user?.name || "Admin"}! 👋
            </h1>
            <p className="text-white/80 text-sm max-w-xl font-medium">
              Pantau omset real-time, unit terjual, performa desain terlaris, pesan pembeli, dan antrean produksi keychain dalam satu tampilan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="ghost"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="text-white bg-white/15 hover:bg-white/25 border border-white/20 rounded-2xl gap-2 font-bold text-sm"
            >
              <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
              {refreshing ? "Menyegarkan..." : "Segarkan"}
            </Button>
            <Link href="/shop" target="_blank">
              <Button
                variant="ghost"
                className="text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-2xl gap-1.5 font-bold text-sm"
              >
                Lihat Toko <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </Link>
            <Link href="/admin/orders">
              <Button className="bg-brand-orange hover:bg-brand-orange/90 text-white rounded-2xl gap-2 font-bold shadow-md">
                Kelola Pesanan <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── KPI CARDS ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Omset */}
        <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-5 shadow-sm hover:border-brand-blue/50 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-foreground/50 uppercase tracking-wider">
              Total Omset
            </span>
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600 tracking-tight">
            {formatRupiah(analytics.totalRevenue)}
          </p>
          <p className="text-xs text-foreground/55 font-medium flex items-center gap-1 mt-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            Rata-rata {formatRupiah(analytics.avgOrderValue)} / order
          </p>
        </div>

        {/* Unit & Pesanan */}
        <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-5 shadow-sm hover:border-brand-blue/50 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-foreground/50 uppercase tracking-wider">
              Unit Terjual
            </span>
            <div className="p-2.5 rounded-2xl bg-blue-100 text-brand-blue">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-brand-blue tracking-tight">
            {analytics.totalPcs.toLocaleString("id-ID")} pcs
          </p>
          <p className="text-xs text-foreground/55 font-medium mt-1.5">
            Dari <strong>{analytics.totalOrders}</strong> total pesanan ({analytics.activeOrdersCount} aktif)
          </p>
        </div>

        {/* Perlu Tindakan */}
        <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-5 shadow-sm hover:border-brand-orange/60 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-foreground/50 uppercase tracking-wider">
              Perlu Diproses
            </span>
            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-600 tracking-tight">
            {analytics.needActionCount}
          </p>
          <p className="text-xs text-foreground/55 font-medium mt-1.5">
            {analytics.statusCounts.pending} menunggu · {analytics.statusCounts.processing} diproses
          </p>
        </div>

        {/* Selesai */}
        <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-5 shadow-sm hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-foreground/50 uppercase tracking-wider">
              Pesanan Selesai
            </span>
            <div className="p-2.5 rounded-2xl bg-purple-100 text-purple-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-purple-600 tracking-tight">
            {analytics.statusCounts.done}
          </p>
          <p className="text-xs text-foreground/55 font-medium mt-1.5">
            Tingkat penyelesaian <strong>{analytics.completionRate}%</strong>
          </p>
        </div>
      </div>

      {/* ── QUICK NAVIGATION HUB ────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/orders"
          className="group flex items-center gap-4 bg-white rounded-3xl border-2 border-brand-blue-light p-5 hover:border-brand-blue hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-foreground">Pesanan &amp; QR</h2>
              {analytics.statusCounts.pending > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                  {analytics.statusCounts.pending} baru
                </span>
              )}
            </div>
            <p className="text-xs text-foreground/55 mt-0.5">
              Konfirmasi bukti bayar, unduh QR &amp; upload hasil
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-brand-blue shrink-0 group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          href="/admin/chat"
          className="group flex items-center gap-4 bg-white rounded-3xl border-2 border-brand-blue-light p-5 hover:border-brand-blue hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-2xl bg-brand-blue-light text-brand-blue flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-foreground">Pesan Masuk</h2>
              {unreadChat > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                  {unreadChat} belum dibaca
                </span>
              )}
            </div>
            <p className="text-xs text-foreground/55 mt-0.5">
              Chat pembeli umum, keranjang &amp; per pesanan
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-brand-blue shrink-0 group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          href="/admin/testimoni"
          className="group flex items-center gap-4 bg-white rounded-3xl border-2 border-brand-blue-light p-5 hover:border-brand-blue hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-brand-orange flex items-center justify-center shrink-0">
            <Star className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-foreground">Testimoni &amp; Katalog</h2>
            </div>
            <p className="text-xs text-foreground/55 mt-0.5">
              {testimonialStats.published}/{testimonialStats.total} testimoni terbit ·{" "}
              {products.length} produk katalog
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-brand-blue shrink-0 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* ── ANALYTICS 2 COLUMNS ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pipeline + Metode Pembayaran */}
        <div className="lg:col-span-7 space-y-6">
          {/* Pipeline Status */}
          <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-brand-blue flex items-center gap-2">
                  <Layers className="w-4 h-4" /> Alur Status Pesanan
                </h3>
                <p className="text-xs text-foreground/50">
                  Distribusi seluruh transaksi berdasarkan tahap pengerjaan
                </p>
              </div>
              <span className="text-xs font-bold text-foreground/50">
                {analytics.totalOrders} total
              </span>
            </div>

            {/* Stacked bar */}
            {analytics.totalOrders > 0 && (
              <div className="h-3.5 w-full rounded-full bg-gray-100 overflow-hidden flex">
                {Object.entries(analytics.statusCounts).map(([key, count]) => {
                  if (count <= 0) return null;
                  const pct = (count / analytics.totalOrders) * 100;
                  return (
                    <div
                      key={key}
                      style={{ width: `${pct}%` }}
                      title={`${STATUS_META[key]?.label ?? key}: ${count}`}
                      className={cn("h-full transition-all", STATUS_META[key]?.bar)}
                    />
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { key: "pending", icon: Clock },
                { key: "confirmed", icon: CheckCircle2 },
                { key: "processing", icon: Sparkles },
                { key: "shipped", icon: Truck },
                { key: "done", icon: CheckCircle2 },
                { key: "cancelled", icon: XCircle },
              ].map(({ key, icon: Icon }) => {
                const meta = STATUS_META[key];
                const count = analytics.statusCounts[key] ?? 0;
                return (
                  <div
                    key={key}
                    className={cn(
                      "rounded-2xl border p-3.5 flex items-center justify-between",
                      meta.cardBg
                    )}
                  >
                    <div>
                      <p className="text-[11px] font-bold opacity-75">{meta.label}</p>
                      <p className="text-xl font-bold mt-0.5">{count}</p>
                    </div>
                    <Icon className="w-5 h-5 opacity-55" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-brand-blue flex items-center gap-2">
              <CreditCard className="w-4 h-4" /> Ringkasan Metode Pembayaran
            </h3>
            <div className="space-y-3">
              {(["qris", "transfer", "cod"] as const).map((key) => {
                const stat = analytics.paymentMap[key] ?? { count: 0, total: 0 };
                const pct =
                  analytics.activeOrdersCount > 0
                    ? Math.round((stat.count / analytics.activeOrdersCount) * 100)
                    : 0;
                const info = PAYMENT_LABELS[key];
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">
                        {info.label}{" "}
                        <span className="text-foreground/45 font-medium">
                          ({stat.count} order · {pct}%)
                        </span>
                      </span>
                      <span className="text-brand-blue">{formatRupiah(stat.total)}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={cn("h-full rounded-full transition-all", info.color)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Top 5 Produk Terlaris */}
        <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-brand-blue-light p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-brand-blue flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Top 5 Desain Terlaris
              </h3>
              <p className="text-xs text-foreground/50">
                Berdasarkan jumlah pcs terjual (pesanan aktif)
              </p>
            </div>
          </div>

          {analytics.topProducts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-sm text-foreground/40 font-medium">
              Belum ada data penjualan produk.
            </div>
          ) : (
            <div className="space-y-3.5 flex-1">
              {analytics.topProducts.map((item, idx) => {
                const widthPct = Math.max(12, Math.round((item.pcs / topMaxPcs) * 100));
                return (
                  <div
                    key={item.name}
                    className="p-3 rounded-2xl bg-[#FFFBF2] border border-brand-blue-light/60 flex items-center gap-3"
                  >
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-white border border-brand-blue-light shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- URL dinamis / katalog */}
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "/logo.jpg";
                        }}
                      />
                      <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-md bg-brand-blue text-white text-[10px] font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-foreground truncate">
                          {item.name}
                        </p>
                        <span className="text-xs font-bold text-brand-orange shrink-0">
                          {item.pcs} pcs
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-brand-blue-light/40 overflow-hidden">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-orange"
                        />
                      </div>
                      <p className="text-[11px] font-medium text-foreground/50">
                        Omset: <strong className="text-foreground/75">{formatRupiah(item.revenue)}</strong>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── RECENT ORDERS TABLE ─────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border-2 border-brand-blue-light p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-brand-blue">Pesanan Terbaru</h2>
            <p className="text-xs text-foreground/50">
              Klik ID pesanan atau tombol Detail untuk membuka halaman pesanan &amp; QR
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "pending", label: "Menunggu" },
                { id: "processing", label: "Diproses" },
                { id: "done", label: "Selesai" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRecentFilter(tab.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold transition-colors border",
                  recentFilter === tab.id
                    ? "bg-brand-blue text-white border-brand-blue"
                    : "bg-[#FFFBF2] text-foreground/65 border-brand-blue-light hover:border-brand-blue"
                )}
              >
                {tab.label}
              </button>
            ))}
            <Link
              href="/admin/orders"
              className="ml-1 text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
            >
              Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {filteredRecentOrders.length === 0 ? (
          <p className="text-foreground/40 text-center py-10 font-medium text-sm">
            Belum ada pesanan untuk filter ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-foreground/50 text-xs uppercase tracking-wider">
                  <th className="text-left py-3 px-3 font-bold">Order ID</th>
                  <th className="text-left py-3 px-3 font-bold">Pelanggan</th>
                  <th className="text-left py-3 px-3 font-bold">Item</th>
                  <th className="text-left py-3 px-3 font-bold">Total</th>
                  <th className="text-left py-3 px-3 font-bold">Status</th>
                  <th className="text-left py-3 px-3 font-bold">Tanggal</th>
                  <th className="text-right py-3 px-3 font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecentOrders.map((order) => {
                  const items = parseOrderItems(order.items_json);
                  const qtySum = items.reduce(
                    (s, it) => s + Math.max(1, Number(it.quantity) || 1),
                    0
                  );
                  const meta = STATUS_META[order.status] ?? STATUS_META.pending;
                  return (
                    <tr
                      key={order.order_id}
                      className="border-b border-gray-50 hover:bg-[#FFFBF2]/70 transition-colors"
                    >
                      <td className="py-3 px-3 font-mono text-xs font-bold">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(order.order_id)}`}
                          className="text-brand-blue hover:underline"
                        >
                          {order.order_id}
                        </Link>
                      </td>
                      <td className="py-3 px-3 font-bold text-foreground">
                        <span className="block truncate max-w-[200px]">
                          {order.customer_name}
                        </span>
                        <span className="block text-[11px] font-normal text-foreground/50">
                          {order.payment_method?.toUpperCase()} · {order.city}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs font-semibold text-foreground/75">
                        {qtySum > 0 ? `${qtySum} pcs` : "-"}
                      </td>
                      <td className="py-3 px-3 font-bold text-brand-blue whitespace-nowrap">
                        {formatRupiah(order.total)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap",
                            meta.pill
                          )}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-foreground/50 whitespace-nowrap">
                        {new Date(order.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(order.order_id)}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue hover:text-brand-orange transition-colors"
                        >
                          Detail <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
