import Link from "next/link";
import { Wallet } from "lucide-react";

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#fdf8f9] px-4 py-10 text-[#243247]">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-3xl border border-[#f0dfe2] bg-white shadow-[0_30px_80px_rgba(122,31,43,0.10)] md:grid-cols-[1.05fr_1fr]">
          <div className="hidden bg-gradient-to-br from-[#45101a] via-[#5a141f] to-[#7a1f2b] p-10 text-white md:flex md:flex-col md:justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10">
                <Wallet size={19} />
              </span>
              <span className="text-[17px] font-extrabold tracking-tight">
                FINTRACK<span className="text-[#f2b9c2]"> AI</span>
              </span>
            </Link>
            <div>
              <h2 className="text-2xl font-extrabold leading-tight">
                Keuangan rapi,
                <br />
                tanpa ribet mencatat.
              </h2>
              <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-white/70">
                OCR struk, asisten AI, dan laporan otomatis dalam satu akun yang
                aman. Data setiap pengguna terisolasi dengan Row Level Security.
              </p>
            </div>
            <p className="text-[11px] text-white/50">
              © 2026 FINTRACK AI · PostgreSQL + Supabase + Gemini
            </p>
          </div>

          <div className="p-7 sm:p-10">
            <Link href="/" className="mb-7 flex items-center gap-2 md:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#7a1f2b] text-white">
                <Wallet size={17} />
              </span>
              <span className="text-[15px] font-extrabold text-[#142d4e]">
                FINTRACK<span className="text-[#7a1f2b]"> AI</span>
              </span>
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1d3049]">{title}</h1>
            <p className="mt-1.5 text-[13px] text-[#7b8798]">{subtitle}</p>
            <div className="mt-6">{children}</div>
            <div className="mt-6 text-center text-[12px] text-[#7b8798]">{footer}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
