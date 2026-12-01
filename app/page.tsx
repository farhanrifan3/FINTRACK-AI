import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Database,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function LandingPage() {
  let loggedIn = false;

  if (isSupabaseConfigured()) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    loggedIn = Boolean(user);
  }

  return (
    <div className="min-h-screen bg-[#fdf8f9] text-[#243247]">
      <header className="sticky top-0 z-40 border-b border-[#f0dfe2] bg-[#fdf8f9]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#7a1f2b] text-white">
              <Wallet size={19} />
            </span>
            <span className="text-[17px] font-extrabold tracking-tight text-[#142d4e]">
              FINTRACK<span className="text-[#7a1f2b]"> AI</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-[#5d6b7d] md:flex">
            <a href="#fitur" className="hover:text-[#7a1f2b]">Fitur</a>
            <a href="#cara-kerja" className="hover:text-[#7a1f2b]">Cara kerja</a>
            <a href="#keamanan" className="hover:text-[#7a1f2b]">Keamanan</a>
          </nav>
          <div className="flex items-center gap-2">
            {loggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1f2b] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#611722]"
              >
                Buka dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-[#5d2430] hover:bg-[#f6e3e6]"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7a1f2b] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#611722]"
                >
                  Daftar gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ecd3d7] bg-[#f9e9ec] px-3 py-1 text-xs font-bold text-[#7a1f2b]">
              <Sparkles size={13} /> Keuangan pribadi bertenaga AI
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-[#1d3049] md:text-[52px]">
              Catat keuangan semudah
              <span className="text-[#7a1f2b]"> mengobrol.</span>
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#6b7788]">
              Fintrack AI membaca struk belanja dengan OCR, memahami transaksi
              lewat Gemini, dan menyimpannya aman per akun di PostgreSQL.
              Multi-user, terenkripsi, dan siap dipakai.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={loggedIn ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7a1f2b] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#7a1f2b]/20 transition hover:-translate-y-0.5 hover:bg-[#611722]"
              >
                {loggedIn ? "Buka dashboard" : "Mulai gratis"} <ArrowRight size={16} />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-[#e3cdd1] bg-white px-6 py-3 text-sm font-bold text-[#5d2430] transition hover:border-[#cfa3aa]"
              >
                Masuk dengan email
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#7b8798]">
              {["Login email & password", "Data terisolasi per user", "OCR + LLM sungguhan"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check size={14} className="text-[#237a65]" /> {item}
                  </li>
                ),
              )}
            </ul>
          </div>

          <div className="relative">
            <div className="absolute -left-6 -top-6 h-40 w-40 rounded-full bg-[#7a1f2b]/10 blur-2xl" />
            <div className="relative rounded-3xl border border-[#eddadd] bg-white p-5 shadow-[0_25px_60px_rgba(122,31,43,0.12)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.14em] text-[#9b8a8f]">
                    TOTAL SALDO
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1d3049]">Rp 12.750.000</p>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#f9e9ec] text-[#7a1f2b]">
                  <Wallet size={17} />
                </span>
              </div>
              <div className="mt-5 flex h-24 items-end gap-2">
                {[38, 55, 44, 70, 52, 86, 62, 78].map((h, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-t-md ${i % 2 ? "bg-[#e8c3c9]" : "bg-[#7a1f2b]"}`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#faf4f5] p-3">
                  <p className="text-[10px] text-[#938083]">Pemasukan</p>
                  <p className="mt-1 text-sm font-bold text-[#237a65]">Rp 8.500.000</p>
                </div>
                <div className="rounded-xl bg-[#faf4f5] p-3">
                  <p className="text-[10px] text-[#938083]">Pengeluaran</p>
                  <p className="mt-1 text-sm font-bold text-[#c26a4d]">Rp 3.250.000</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#f1e0e3] bg-white p-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f9e9ec] text-[#7a1f2b]">
                  <ScanLine size={16} />
                </span>
                <div className="text-[11px] leading-tight">
                  <p className="font-bold text-[#34445a]">Nota terbaca otomatis</p>
                  <p className="text-[#9aa4b0]">Indomaret · Rp 87.500 · Makanan</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="border-y border-[#f0dfe2] bg-white/60 py-16">
          <div className="mx-auto max-w-6xl px-5">
            <div className="max-w-xl">
              <p className="text-xs font-extrabold tracking-[0.18em] text-[#7a1f2b]">FITUR TERINTEGRASI</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1d3049]">
                Bukan lagi prototype.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6b7788]">
                Semua lapisan sudah tersambung: autentikasi, database, OCR, dan
                model bahasa.
              </p>
            </div>
            <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  title: "Login multi-user",
                  desc: "Email & password via Supabase Auth, sesi aman, data tiap akun terpisah oleh RLS.",
                },
                {
                  icon: Database,
                  title: "PostgreSQL",
                  desc: "Transaksi, dompet, anggaran, nota, dan chat tersimpan permanen di database.",
                },
                {
                  icon: ScanLine,
                  title: "OCR sungguhan",
                  desc: "Tesseract.js membaca teks struk di perangkat, lalu AI merapikan datanya.",
                },
                {
                  icon: Sparkles,
                  title: "LLM Gemini",
                  desc: "Chat finansial dan ekstraksi transaksi memakai Google Gemini di server.",
                },
              ].map((f) => (
                <div
                  key={f.title}
                  className="rounded-2xl border border-[#f0dfe2] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#7a1f2b]/5"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f9e9ec] text-[#7a1f2b]">
                    <f.icon size={19} />
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-[#2b3b50]">{f.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#7b8798]">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-[#1d3049]">
            Tiga langkah mulai
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              ["Daftar & masuk", "Buat akun dengan email dan password. Setiap akun mendapat ruang data sendiri."],
              ["Catat atau foto", "Ketik transaksi di chat, atau unggah foto nota untuk dibaca OCR."],
              ["AI merapikan", "Gemini menyusun kategori, nominal, dan tanggal. Konfirmasi untuk menyimpan."],
            ].map(([title, desc], i) => (
              <div key={title} className="relative rounded-2xl border border-[#f0dfe2] bg-white p-6">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#7a1f2b] text-sm font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#2b3b50]">{title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#7b8798]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="keamanan" className="mx-auto max-w-6xl px-5 pb-16">
          <div className="rounded-3xl bg-gradient-to-br from-[#45101a] via-[#5a141f] to-[#7a1f2b] px-7 py-10 text-white md:px-12">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                  Data keuanganmu, terpisah dan terlindungi.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Row Level Security PostgreSQL memastikan setiap pengguna hanya
                  bisa membaca dan menulis datanya sendiri. API key LLM tidak
                  pernah dikirim ke browser.
                </p>
              </div>
              <Link
                href={loggedIn ? "/dashboard" : "/register"}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#7a1f2b] transition hover:bg-[#f9e9ec]"
              >
                {loggedIn ? "Kembali ke dashboard" : "Buat akun sekarang"} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#f0dfe2] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-[#938083] md:flex-row">
          <span>© 2026 FINTRACK AI — Personal finance, made simpler with AI.</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1"><BarChart3 size={13} /> Analitik</span>
            <span className="flex items-center gap-1"><ScanLine size={13} /> OCR</span>
            <span className="flex items-center gap-1"><Sparkles size={13} /> Gemini</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
