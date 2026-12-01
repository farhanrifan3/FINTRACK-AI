# FINTRACK AI

Aplikasi keuangan pribadi multi-user dengan autentikasi Supabase, database PostgreSQL, OCR nota, dan asisten AI Gemini.

## Status

Fitur yang sudah terhubung:

- Login/register email & password dengan Supabase Auth dan sesi cookie.
- Dashboard terproteksi middleware, data per akun diisolasi Row Level Security.
- CRUD transaksi (tambah, hapus, cari, filter, ekspor CSV).
- Dompet/rekening dengan saldo yang sinkron otomatis lewat trigger PostgreSQL.
- Kategori dan anggaran bulanan dengan perhitungan pemakaian real-time.
- Chat finansial Gemini yang bisa membuat draft transaksi untuk dikonfirmasi.
- OCR nota di browser dengan Tesseract.js (`ind` + `eng`), lalu ekstraksi data oleh Gemini.
- Upload foto nota ke bucket privat Supabase Storage.
- Analitik, laporan bulanan, ekspor CSV, dan pengaturan profil.
- Landing page, login, dan register responsif.

## Menjalankan secara lokal

Persyaratan: Node.js 20 LTS dan npm 10+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka http://localhost:3000.

### 1. Siapkan Supabase

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **Project Settings → API**, salin Project URL dan anon public key.
3. Isi `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 2. Jalankan migrasi

Buka **Supabase → SQL Editor**, lalu jalankan berurutan:

1. `supabase/migrations/0001_init.sql` — tabel, RLS, seed kategori/dompet/anggaran untuk user baru, dan bucket `receipts`.
2. `supabase/migrations/0002_wallet_balance.sql` — trigger yang menjaga saldo dompet tetap sinkron saat transaksi ditambah/diubah/dihapus.

Tanpa migrasi, route `/dashboard` akan menampilkan halaman panduan setup, bukan error mentah.

### 3. Atur autentikasi

Di **Authentication → Providers → Email**:

- Untuk pengembangan cepat, matikan **Confirm email** agar user langsung masuk setelah daftar.
- Untuk produksi, biarkan konfirmasi email aktif dan atur Site URL/Redirect URL ke domain aplikasi.

### 4. Gemini

Buat API key di [Google AI Studio](https://aistudio.google.com/apikey). Key hanya dipakai di server (`app/api/chat` dan `app/api/ocr/parse`), tidak pernah dikirim ke browser.

`gemini-3.5-flash-lite` dipakai sebagai model default karena lebih cepat dan stabil. Jika model yang diatur sedang sibuk atau melewati batas waktu, aplikasi otomatis mencoba model fallback agar AI Assistant tetap merespons.

## Struktur penting

```
app/
  dashboard/page.tsx        # auth gate + load data server-side + seed workspace
  api/chat/route.ts         # Gemini chat + draft transaksi + riwayat
  api/ocr/parse/route.ts    # Gemini merapikan teks OCR
  login, register, auth/
components/
  dashboard/                # dashboard modular (aktif)
  legacy/FintrackApp.tsx    # integrasi lama satu file, disimpan sebagai referensi
lib/
  dashboard.ts              # agregasi, periode, anggaran, insight
  csv.ts                    # ekspor CSV
  ocr.ts                    # Tesseract.js di browser
  gemini.ts                 # helper Gemini + JSON schema
  supabase/                 # client browser/server
supabase/migrations/        # skema + trigger saldo
```

## Keamanan

- RLS aktif pada semua tabel dan storage policy membatasi file ke folder `auth.uid()`.
- API route memeriksa sesi Supabase sebelum memanggil Gemini.
- `GEMINI_API_KEY` hanya dibaca di server.
- Transaksi dari chat/OCR selalu berupa draft sampai pengguna menekan konfirmasi.
- Jangan memakai anon key sebagai service role key. Service role tidak dibutuhkan aplikasi ini.

## Perintah

```bash
npm run dev      # development
npm run build    # production build + typecheck
npm run start    # jalankan hasil build
npm run lint     # ESLint Next.js
```
