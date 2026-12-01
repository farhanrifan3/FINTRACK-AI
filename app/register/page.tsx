"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setNeedsConfirm(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Buat akun Fintrack"
      subtitle="Satu akun untuk seluruh dompet, transaksi, dan laporanmu."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href="/login" className="font-bold text-[#7a1f2b] hover:underline">
            Masuk di sini
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured() && (
        <div className="mb-4 rounded-xl border border-[#f0d4a8] bg-[#fff7e8] p-3 text-[12px] leading-relaxed text-[#8a6420]">
          Supabase belum dikonfigurasi. Isi <b>NEXT_PUBLIC_SUPABASE_URL</b> dan{" "}
          <b>NEXT_PUBLIC_SUPABASE_ANON_KEY</b> di environment.
        </div>
      )}

      {needsConfirm ? (
        <div className="rounded-2xl border border-[#cfe7dd] bg-[#f1f9f5] p-5 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#e2f1ea] text-[#237a65]">
            <MailCheck size={21} />
          </span>
          <h2 className="mt-3 text-sm font-bold text-[#2b3b50]">Cek email untuk konfirmasi</h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#6b7788]">
            Kami mengirim tautan konfirmasi ke <b>{email}</b>. Setelah diklik,
            kamu bisa masuk.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#7a1f2b] px-4 py-2.5 text-[12px] font-bold text-white hover:bg-[#611722]"
          >
            Ke halaman masuk <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-[12px] font-bold text-[#5d6b7d]">
            Nama lengkap
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama kamu"
              autoComplete="name"
              className="mt-1.5 w-full rounded-xl border border-[#e4d9db] bg-white px-3.5 py-2.5 text-[13px] font-normal text-[#243247] outline-none transition focus:border-[#b57d86] focus:ring-4 focus:ring-[#7a1f2b]/10"
            />
          </label>

          <label className="block text-[12px] font-bold text-[#5d6b7d]">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              className="mt-1.5 w-full rounded-xl border border-[#e4d9db] bg-white px-3.5 py-2.5 text-[13px] font-normal text-[#243247] outline-none transition focus:border-[#b57d86] focus:ring-4 focus:ring-[#7a1f2b]/10"
            />
          </label>

          <label className="block text-[12px] font-bold text-[#5d6b7d]">
            Password
            <span className="relative mt-1.5 block">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#e4d9db] bg-white px-3.5 py-2.5 pr-11 text-[13px] font-normal text-[#243247] outline-none transition focus:border-[#b57d86] focus:ring-4 focus:ring-[#7a1f2b]/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9aa4b0] hover:text-[#7a1f2b]"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          <label className="block text-[12px] font-bold text-[#5d6b7d]">
            Konfirmasi password
            <input
              type={showPassword ? "text" : "password"}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ulangi password"
              autoComplete="new-password"
              className="mt-1.5 w-full rounded-xl border border-[#e4d9db] bg-white px-3.5 py-2.5 text-[13px] font-normal text-[#243247] outline-none transition focus:border-[#b57d86] focus:ring-4 focus:ring-[#7a1f2b]/10"
            />
          </label>

          {error && (
            <div className="rounded-xl border border-[#f0c9cd] bg-[#fdf0f1] p-3 text-[12px] leading-relaxed text-[#9b2c3b]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7a1f2b] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-[#7a1f2b]/15 transition hover:bg-[#611722] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                Daftar gratis <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
