-- ═══════════════════════════════════════════════════════════════
-- Doodaily Art — Skema Lengkap Database Supabase (PostgreSQL)
-- Jalankan di Supabase Dashboard → SQL Editor.
-- Aman dijalankan ulang (IF NOT EXISTS).
-- ═══════════════════════════════════════════════════════════════

-- 1. TABEL USERS (Pengguna & Admin)
CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. TABEL ORDERS (Transaksi Pesanan)
CREATE TABLE IF NOT EXISTS public.orders (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  notes TEXT DEFAULT '',
  payment_method TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal NUMERIC NOT NULL,
  shipping NUMERIC NOT NULL DEFAULT 0,
  total NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_proof TEXT DEFAULT '',
  result_image TEXT DEFAULT '',
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS orders_user_id_idx
  ON public.orders (user_id, created_at DESC);

-- 3. TABEL TESTIMONIALS (Ulasan Pembeli)
CREATE TABLE IF NOT EXISTS public.testimonials (
  id BIGSERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  product_name TEXT DEFAULT '',
  message TEXT DEFAULT '',
  image_path TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_by BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS testimonials_published_idx
  ON public.testimonials (is_published, sort_order DESC, created_at DESC);

-- 4. TABEL CHAT_THREADS (Percakapan Pembeli ↔ Admin / Bot)
CREATE TABLE IF NOT EXISTS public.chat_threads (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('general', 'cart', 'order')),
  order_id TEXT NULL,
  subject TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  last_message_preview TEXT NOT NULL DEFAULT '',
  unread_for_admin INT NOT NULL DEFAULT 0,
  unread_for_user INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  bot_paused BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE UNIQUE INDEX IF NOT EXISTS chat_threads_user_kind_uniq
  ON public.chat_threads (user_id, kind)
  WHERE kind IN ('general', 'cart');

CREATE UNIQUE INDEX IF NOT EXISTS chat_threads_order_uniq
  ON public.chat_threads (order_id)
  WHERE kind = 'order' AND order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS chat_threads_last_msg_idx
  ON public.chat_threads (last_message_at DESC);

-- 5. TABEL CHAT_MESSAGES (Isi Pesan dalam Thread)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id BIGSERIAL PRIMARY KEY,
  thread_id BIGINT NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  sender_id BIGINT NULL REFERENCES public.users(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin', 'bot')),
  body TEXT NOT NULL CHECK (char_length(body) <= 2000),
  read_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS chat_messages_thread_id_idx
  ON public.chat_messages (thread_id, id ASC);

-- 6. TABEL KEYCHAIN_TAGS (Smart QR Keychain per Pesanan / Unit)
CREATE TABLE IF NOT EXISTS public.keychain_tags (
  id BIGSERIAL PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL REFERENCES public.orders(order_id) ON DELETE CASCADE,
  user_id BIGINT NULL REFERENCES public.users(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL DEFAULT '',
  display_title TEXT NOT NULL DEFAULT '',
  owner_message TEXT NOT NULL DEFAULT '',
  contact_info TEXT NOT NULL DEFAULT '',
  show_contact BOOLEAN NOT NULL DEFAULT FALSE,
  is_lost BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS keychain_tags_order_id_idx
  ON public.keychain_tags (order_id);

CREATE INDEX IF NOT EXISTS keychain_tags_user_id_idx
  ON public.keychain_tags (user_id);

-- 7. TABEL KEYCHAIN_REPORTS (Laporan Penemuan dari Halaman Publik /k/[token])
CREATE TABLE IF NOT EXISTS public.keychain_reports (
  id BIGSERIAL PRIMARY KEY,
  tag_id BIGINT NOT NULL REFERENCES public.keychain_tags(id) ON DELETE CASCADE,
  finder_name TEXT NOT NULL,
  finder_contact TEXT NOT NULL,
  found_location TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS keychain_reports_tag_id_idx
  ON public.keychain_reports (tag_id, created_at DESC);

-- 8. MATIKAN ROW LEVEL SECURITY (RLS) AGAR BACKEND NEXT.JS BISA BACA & TULIS
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_threads DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.keychain_tags DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.keychain_reports DISABLE ROW LEVEL SECURITY;

-- 9. SUPABASE STORAGE BUCKET ("uploads")
-- Dipakai untuk: bukti bayar (`bukti/`), referensi custom (`referensi/`),
-- testimoni (`testimoni/`), dan foto hasil jadi (`hasil/`).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'uploads',
  'uploads',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read uploads" ON storage.objects;
CREATE POLICY "Public read uploads"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'uploads');
