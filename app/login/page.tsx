"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [nextPath, setNextPath] = useState("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      setNextPath(next);
    }
    const queryError = params.get("error");
    if (queryError) setError(queryError);
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(
          signInError.message.toLowerCase().includes("invalid")
            ? "Email atau password salah. Periksa kembali."
            : signInError.message,
        );
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    setError("");
    if (!email.trim()) {
      setError("Isi email terlebih dahulu untuk mengirim tautan reset.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/auth/callback?next=/login` },
      );
      if (resetError) throw resetError;
      setResetSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim email reset.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Masuk ke akunmu"
      subtitle="Gunakan email dan password yang terdaftar."
      footer={
        <>
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-[#7a1f2b] hover:underline">
            Daftar gratis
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

      {resetSent && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#cfe7dd] bg-[#f1f9f5] p-3 text-[12px] text-[#237a65]">
          <Mail size={15} className="mt-0.5 shrink-0" />
          Tautan reset password sudah dikirim ke {email}. Cek inbox/spam.
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              autoComplete="current-password"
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

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={resetPassword}
            className="text-[11px] font-semibold text-[#7a1f2b] hover:underline"
          >
            Lupa password?
          </button>
        </div>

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
          {loading ? <Loader2 size={16} className="animate-spin" /> : <>Masuk <ArrowRight size={16} /></>}
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-[#938083]">
        Dengan masuk, kamu menyetujui bahwa ini adalah aplikasi keuangan versi
        pengembangan.
      </p>
    </AuthShell>
  );
}
