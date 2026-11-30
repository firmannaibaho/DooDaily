"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { FloatingElement } from "@/components/stickers/FloatingElement";
import { Sparkle, Star } from "@/components/stickers/Decorations";
import { products } from "@/lib/products";
import { cn } from "@/lib/utils";

interface PublishedTestimonial {
  id: number;
  customer_name: string;
  product_name: string;
  message: string;
  image_url: string;
}

const CATALOG_SHOWCASE = products.slice(0, 8).map((p, idx) => ({
  id: `catalog-${p.id}`,
  title: p.name,
  subtitle: p.category.replace(/-/g, " "),
  image: p.images[0] || "/logo.jpg",
  href: `/shop/${p.slug}`,
  height: idx % 2 === 0 ? "h-64" : "h-80",
}));

export default function CommunityPage() {
  const [testimonials, setTestimonials] = useState<PublishedTestimonial[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/testimonials")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { testimonials?: PublishedTestimonial[] } | null) => {
        if (!cancelled && Array.isArray(data?.testimonials)) {
          setTestimonials(data.testimonials);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const hasTestimonials = testimonials.length > 0;

  return (
    <div className="container mx-auto px-4 py-12 max-w-7xl min-h-screen">
      {/* Header */}
      <div className="text-center mb-16 relative">
        <FloatingElement className="-top-8 left-1/4 hidden md:block">
          <Star className="text-brand-orange w-12 h-12" />
        </FloatingElement>
        <FloatingElement className="-top-4 right-1/4 hidden md:block" delay={0.5}>
          <Sparkle className="text-brand-blue w-10 h-10" />
        </FloatingElement>

        <h1 className="font-display text-5xl md:text-7xl text-brand-blue mb-4">
          Made by You
        </h1>
        <p className="text-xl text-foreground/70 font-medium max-w-2xl mx-auto mb-8">
          Galeri karya &amp; ulasan nyata komunitas Doodaily! Mulai dari gantungan
          kunci custom hingga stiker favorit pelanggan kami.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/customize">
            <Button size="lg" className="rounded-full h-14 px-8 text-lg font-bold">
              Buat Custom Keychain ✨
            </Button>
          </Link>
          <Link href="/testimoni">
            <Button
              variant="outline"
              size="lg"
              className="rounded-full h-14 px-8 text-lg font-bold"
            >
              Lihat Semua Testimoni
            </Button>
          </Link>
        </div>
      </div>

      {/* Masonry Grid: testimoni nyata jika ada, atau galeri produk asli */}
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
        {hasTestimonials
          ? testimonials.map((item, idx) => (
              <div key={item.id} className="break-inside-avoid relative group">
                <div
                  className={cn(
                    "w-full bg-[#FFFBF2] rounded-3xl border-2 border-brand-blue-light overflow-hidden relative flex flex-col p-3 sticker-shadow-hover transition-all duration-300",
                    idx % 2 === 0 ? "h-72" : "h-88"
                  )}
                >
                  <div className="relative flex-grow rounded-2xl overflow-hidden bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element -- URL dinamis dari Supabase Storage */}
                    <img
                      src={item.image_url}
                      alt={item.customer_name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="pt-3 px-1">
                    <p className="font-bold text-sm text-brand-blue truncate">
                      {item.customer_name}
                    </p>
                    {item.product_name && (
                      <p className="text-xs font-medium text-foreground/55 truncate">
                        {item.product_name}
                      </p>
                    )}
                    {item.message && (
                      <p className="text-xs text-foreground/75 mt-1 line-clamp-2">
                        &ldquo;{item.message}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          : CATALOG_SHOWCASE.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="block break-inside-avoid relative group"
              >
                <div
                  className={cn(
                    "w-full bg-[#FFFBF2] rounded-3xl border-2 border-brand-blue-light overflow-hidden relative flex flex-col p-3 sticker-shadow-hover transition-all duration-300",
                    item.height
                  )}
                >
                  <div className="relative flex-grow rounded-2xl overflow-hidden bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element -- gambar katalog statis */}
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="pt-3 px-1">
                    <p className="font-bold text-sm text-brand-blue truncate">
                      {item.title}
                    </p>
                    <p className="text-xs font-medium text-foreground/55 capitalize">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
      </div>
    </div>
  );
}
