import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCard,
  HelpCircle,
  MessageCircle,
  QrCode,
  RotateCcw,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Bantuan & Informasi (FAQ, Pengiriman, Pembayaran, Retur)",
  description:
    "Pusat bantuan Doodaily Art: FAQ produk & Smart QR Keychain, informasi pengiriman Medan/USU, metode pembayaran, dan kebijakan pengembalian.",
};

const FAQ_ITEMS = [
  {
    q: "Bagaimana cara memesan keychain atau stiker di Doodaily Art?",
    a: "Pilih desain dari halaman Shop (/shop) atau buat desain custom di halaman Customize (/customize), masukkan ke keranjang, lalu selesaikan pesanan di halaman Checkout (/checkout). Pastikan kamu sudah login terlebih dahulu agar pesanan tercatat di akunmu.",
  },
  {
    q: "Bagaimana cara kerja fitur Smart QR Keychain?",
    a: "Saat Checkout Step 1, kamu bisa memilih Tanpa QR (Rp 10.000/item), 1 QR per Unit (Rp 15.000/item), atau 1 QR per Pesanan (Rp 15.000/item). Setelah pesanan dibuat, buka /my-orders lalu klik 'Kelola Info & QR Keychain' untuk mengatur label, pesan pemilik, kontak, dan status hilang. Jika keychain hilang dan di-scan orang lain, penemu bisa langsung mengirim laporan temuan yang masuk ke /my-orders milikmu.",
  },
  {
    q: "Bagaimana cara memesan Custom Keychain?",
    a: "Buka halaman Customize (/customize), tulis instruksi desain untuk admin, unggah gambar referensi (JPG/PNG/WEBP/GIF maks. 5 MB) atau tempel link referensi, tambahkan nama/inisial bila perlu, lalu klik Masukkan Keranjang.",
  },
  {
    q: "Di mana saya bisa melacak status pesanan dan melihat foto hasil jadi?",
    a: "Semua riwayat pesanan, status pengerjaan, bukti bayar, catatan admin, foto hasil jadi, dan pengelolaan QR tersedia di halaman Pesanan Saya (/my-orders).",
  },
];

export default function SupportPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl min-h-[80vh] space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="inline-block px-4 py-1 rounded-full bg-brand-blue-light text-brand-blue text-xs font-bold uppercase tracking-wider">
          Pusat Bantuan Doodaily Art
        </span>
        <h1 className="font-display text-4xl md:text-5xl text-brand-blue">
          Support &amp; Informasi
        </h1>
        <p className="text-foreground/70 font-medium max-w-xl mx-auto text-sm md:text-base">
          Semua informasi seputar pertanyaan umum, pengiriman, metode pembayaran, dan kebijakan pengembalian produk Doodaily Art.
        </p>

        {/* Quick jump pills */}
        <div className="flex flex-wrap justify-center gap-2 pt-3">
          <a
            href="#faq"
            className="px-4 py-2 rounded-full bg-white border-2 border-brand-blue-light hover:border-brand-blue text-xs font-bold text-brand-blue transition-colors"
          >
            FAQ
          </a>
          <a
            href="#shipping"
            className="px-4 py-2 rounded-full bg-white border-2 border-brand-blue-light hover:border-brand-blue text-xs font-bold text-brand-blue transition-colors"
          >
            Pengiriman
          </a>
          <a
            href="#payment"
            className="px-4 py-2 rounded-full bg-white border-2 border-brand-blue-light hover:border-brand-blue text-xs font-bold text-brand-blue transition-colors"
          >
            Pembayaran
          </a>
          <a
            href="#returns"
            className="px-4 py-2 rounded-full bg-white border-2 border-brand-blue-light hover:border-brand-blue text-xs font-bold text-brand-blue transition-colors"
          >
            Pengembalian
          </a>
        </div>
      </div>

      {/* 1. FAQ */}
      <section
        id="faq"
        className="scroll-mt-24 bg-white rounded-3xl border-2 border-brand-blue-light p-6 md:p-8 shadow-sm space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-blue-light text-brand-blue flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-brand-blue">
              Pertanyaan Umum (FAQ)
            </h2>
            <p className="text-xs font-medium text-foreground/55">
              Jawaban cepat untuk hal yang paling sering ditanyakan pembeli
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl bg-[#FFFBF2] border border-brand-blue-light/70 p-4 space-y-1.5"
            >
              <h3 className="font-bold text-sm text-foreground flex items-start gap-2">
                <QrCode className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                {item.q}
              </h3>
              <p className="text-sm text-foreground/75 font-medium leading-relaxed pl-6">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Shipping */}
      <section
        id="shipping"
        className="scroll-mt-24 bg-white rounded-3xl border-2 border-brand-blue-light p-6 md:p-8 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-brand-blue">
              Pengiriman (Shipping)
            </h2>
            <p className="text-xs font-medium text-foreground/55">
              Pengiriman langsung dari studio kami di Medan
            </p>
          </div>
        </div>

        <ul className="space-y-2.5 text-sm text-foreground/80 font-medium list-disc pl-5">
          <li>
            <strong>Area Kampus USU (Universitas Sumatera Utara):</strong>{" "}
            <span className="text-emerald-600 font-bold">GRATIS ongkir</span> (bisa janjian titik temu / antar langsung di area kampus).
          </li>
          <li>
            <strong>Area Medan di luar Kampus USU:</strong> pengiriman menggunakan{" "}
            <strong>GoSend</strong> dengan tarif menyesuaikan jarak dari lokasi toko.
          </li>
          <li>
            <strong>Konfirmasi Ongkir:</strong> nominal checkout di website hanya menghitung harga produk. Untuk pengiriman di luar area USU, ongkir dikonfirmasi terpisah melalui fitur Chat Admin.
          </li>
        </ul>
      </section>

      {/* 3. Payment Methods */}
      <section
        id="payment"
        className="scroll-mt-24 bg-white rounded-3xl border-2 border-brand-blue-light p-6 md:p-8 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-brand-blue">
              Metode Pembayaran (Payment Methods)
            </h2>
            <p className="text-xs font-medium text-foreground/55">
              Pilihan pembayaran yang tersedia saat checkout
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#FFFBF2] border border-brand-blue-light/70 p-4 space-y-1">
            <p className="font-bold text-sm text-brand-blue">QRIS</p>
            <p className="text-xs text-foreground/70 font-medium">
              Scan kode QRIS lewat GoPay, OVO, DANA, ShopeePay, atau m-banking, lalu unggah bukti bayar di Step 3 checkout.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFFBF2] border border-brand-blue-light/70 p-4 space-y-1">
            <p className="font-bold text-sm text-brand-blue">Transfer Bank</p>
            <p className="text-xs text-foreground/70 font-medium">
              Transfer ke rekening resmi Doodaily Art sesuai nominal pesanan, lalu unggah struk transfer di Step 3 checkout.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFFBF2] border border-brand-blue-light/70 p-4 space-y-1">
            <p className="font-bold text-sm text-brand-blue">COD (Bayar di Tempat)</p>
            <p className="text-xs text-foreground/70 font-medium">
              Bayar tunai langsung saat barang diterima (sangat cocok untuk pengantaran area Kampus USU &amp; sekitar).
            </p>
          </div>
        </div>
      </section>

      {/* 4. Returns */}
      <section
        id="returns"
        className="scroll-mt-24 bg-white rounded-3xl border-2 border-brand-blue-light p-6 md:p-8 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-brand-blue">
              Pengembalian &amp; Garansi (Returns)
            </h2>
            <p className="text-xs font-medium text-foreground/55">
              Ketentuan klaim apabila pesanan tidak sesuai atau rusak
            </p>
          </div>
        </div>

        <ul className="space-y-2.5 text-sm text-foreground/80 font-medium list-disc pl-5">
          <li>
            Jika produk yang diterima <strong>cacat produksi, pecah/rusak saat pengiriman, atau salah desain</strong> dari pihak kami, kami siap mengganti dengan yang baru.
          </li>
          <li>
            Ajukan klaim maksimal <strong>2×24 jam</strong> setelah barang diterima dengan melampirkan foto/video kondisi produk melalui fitur Chat Pesanan di halaman <strong>/my-orders</strong>.
          </li>
          <li>
            Untuk pesanan <strong>Custom Keychain</strong> yang sudah diproduksi sesuai persetujuan desain &amp; foto referensi, pembatalan atau retur karena perubahan selera tidak dapat diproses.
          </li>
        </ul>
      </section>

      {/* CTA */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-blue to-[#355D99] p-6 md:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="font-display text-2xl">Masih ada pertanyaan lain?</h3>
          <p className="text-sm text-white/80 font-medium">
            Tim Doodaily Art siap bantu langsung lewat Chat atau halaman Contact.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/chat">
            <Button className="bg-brand-orange hover:bg-brand-orange/90 text-white rounded-full gap-2 font-bold">
              <MessageCircle className="w-4 h-4" /> Buka Chat
            </Button>
          </Link>
          <Link href="/contact">
            <Button
              variant="outline"
              className="bg-white/10 hover:bg-white/20 text-white border-white/30 rounded-full font-bold"
            >
              Halaman Contact
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
