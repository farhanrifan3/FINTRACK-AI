import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowRight, Database, KeyRound, Terminal } from "lucide-react";
import DashboardApp from "@/components/dashboard/DashboardApp";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { budgetUsage, currentPeriod } from "@/lib/dashboard";
import type {
  Budget,
  Category,
  ChatMessage,
  DashboardData,
  DraftTransaction,
  Profile,
  Receipt,
  Transaction,
  Wallet,
} from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_WALLETS = [
  { name: "BCA", type: "Rekening bank", account_number: "•••• 2841", tone: "navy", balance: 0 },
  { name: "Tunai", type: "Uang cash", account_number: "Dompet fisik", tone: "green", balance: 0 },
  { name: "GoPay", type: "E-wallet", account_number: "•••• 9012", tone: "blue", balance: 0 },
  { name: "Dana darurat", type: "Tabungan", account_number: "Target simpanan", tone: "purple", balance: 0 },
];

const DEFAULT_CATEGORIES = [
  { name: "Makanan", color: "#7A1F2B" },
  { name: "Transportasi", color: "#5B8DEF" },
  { name: "Belanja", color: "#E6A23C" },
  { name: "Tagihan", color: "#9B83D5" },
  { name: "Pendidikan", color: "#2F8F83" },
  { name: "Kesehatan", color: "#E27A9A" },
  { name: "Hiburan", color: "#C2703D" },
  { name: "Honorarium", color: "#237A65" },
  { name: "Proyek", color: "#4C6EF5" },
  { name: "Lainnya", color: "#9AA7B7" },
];

const DEFAULT_BUDGETS: Record<string, number> = {
  Makanan: 1000000,
  Transportasi: 600000,
  Belanja: 750000,
  Hiburan: 300000,
};

type DbError = { message?: string; details?: string; hint?: string; code?: string };

const fail = (error: DbError | null, context: string) => {
  if (!error) return;
  const parts = [error.message, error.details, error.hint].filter(Boolean);
  throw new Error(`${context}: ${parts.join(" — ") || "kesalahan database tidak diketahui"}`);
};

const relationName = (relation: unknown) => {
  if (!relation) return null;
  if (Array.isArray(relation)) {
    return (relation[0] as { name?: string } | undefined)?.name ?? null;
  }
  return (relation as { name?: string }).name ?? null;
};

function SetupNotice({ message }: { message: string }) {
  return (
    <main className="min-h-screen bg-[#fdf8f9] px-4 py-12 text-[#243247]">
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#f0dfe2] bg-white p-7 shadow-[0_25px_60px_rgba(122,31,43,0.10)] sm:p-10">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fdf0f1] text-[#9b2c3b]">
          <AlertTriangle size={23} />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#1d3049]">
          Database belum siap
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#6b7788]">
          Akun dan sesi Supabase sudah aktif, tetapi tabel aplikasi belum bisa
          dibaca. Jalankan migrasi SQL berikut di Supabase, lalu muat ulang
          halaman ini.
        </p>

        <div className="mt-6 space-y-3">
          {[
            {
              icon: Database,
              title: "1. Jalankan skema awal",
              body: "Buka Supabase → SQL Editor, tempel isi supabase/migrations/0001_init.sql lalu Run.",
            },
            {
              icon: Terminal,
              title: "2. Sinkronkan saldo dompet",
              body: "Jalankan supabase/migrations/0002_wallet_balance.sql agar saldo dompet ikut berubah saat transaksi ditambah atau dihapus.",
            },
            {
              icon: KeyRound,
              title: "3. Periksa environment",
              body: "Pastikan NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan GEMINI_API_KEY sudah diisi di .env.local maupun Vercel.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-2xl border border-[#f0dfe2] bg-[#fdf9fa] p-4"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#7a1f2b]">
                <item.icon size={17} />
              </span>
              <div>
                <p className="text-sm font-bold text-[#2b3b50]">{item.title}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#7b8798]">{item.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-[#f0d4a8] bg-[#fff7e8] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8a6420]">
            Detail teknis
          </p>
          <p className="mt-1 break-words font-mono text-[11px] leading-relaxed text-[#8a6420]">
            {message}
          </p>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-[#7a1f2b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#611722]"
          >
            Muat ulang <ArrowRight size={15} />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-[#e3cdd1] bg-white px-5 py-2.5 text-sm font-bold text-[#5d2430] hover:border-[#cfa3aa]"
          >
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </main>
  );
}

async function ensureWorkspace(
  supabase: ReturnType<typeof createClient>,
  user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> },
) {
  const { data: existingProfile, error: profileError } = await supabase
    .from("profiles")
    .select("id,full_name,email,currency,timezone")
    .eq("id", user.id)
    .maybeSingle();
  fail(profileError, "Gagal membaca profil");

  if (!existingProfile) {
    const fallbackName =
      (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      user.email?.split("@")[0] ||
      "Pengguna";
    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        full_name: fallbackName,
        email: user.email ?? null,
      },
      { onConflict: "id" },
    );
    fail(error, "Gagal membuat profil");
  }

  const { data: walletRows, error: walletError } = await supabase
    .from("wallets")
    .select("id,name,type,account_number,balance,tone")
    .order("created_at");
  fail(walletError, "Gagal membaca dompet");

  let wallets = (walletRows ?? []) as Wallet[];
  if (wallets.length === 0) {
    const { data, error } = await supabase
      .from("wallets")
      .insert(DEFAULT_WALLETS.map((wallet) => ({ ...wallet, user_id: user.id })))
      .select("id,name,type,account_number,balance,tone");
    fail(error, "Gagal membuat dompet awal");
    wallets = (data ?? []) as Wallet[];
  }

  const { data: categoryRows, error: categoryError } = await supabase
    .from("categories")
    .select("id,name,color")
    .order("name");
  fail(categoryError, "Gagal membaca kategori");

  let categories = (categoryRows ?? []) as Category[];
  if (categories.length === 0) {
    const { data, error } = await supabase
      .from("categories")
      .insert(DEFAULT_CATEGORIES.map((category) => ({ ...category, user_id: user.id })))
      .select("id,name,color");
    fail(error, "Gagal membuat kategori awal");
    categories = (data ?? []) as Category[];

    const period = currentPeriod();
    const budgetRows = categories
      .filter((category) => DEFAULT_BUDGETS[category.name])
      .map((category) => ({
        user_id: user.id,
        category_id: category.id,
        period,
        limit_amount: DEFAULT_BUDGETS[category.name],
      }));
    if (budgetRows.length > 0) {
      const { error: budgetError } = await supabase.from("budgets").insert(budgetRows);
      fail(budgetError, "Gagal membuat anggaran awal");
    }
  }

  return { wallets, categories };
}

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  try {
    const { wallets, categories } = await ensureWorkspace(supabase, user);

    const [profileResult, transactionResult, budgetResult, receiptResult, chatResult] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id,full_name,email,currency,timezone")
          .eq("id", user.id)
          .single(),
        supabase
          .from("transactions")
          .select(
            "id,title,amount,type,method,source,notes,occurred_at,wallet_id,category_id,receipt_id,wallets(name),categories(name)",
          )
          .order("occurred_at", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1000),
        supabase
          .from("budgets")
          .select("id,category_id,period,limit_amount,categories(name,color)")
          .eq("period", currentPeriod())
          .order("created_at"),
        supabase
          .from("receipts")
          .select("id,file_name,merchant,total,status,occurred_at,storage_path,mime_type,created_at")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("chat_messages")
          .select("id,role,content,drafts,created_at")
          .order("created_at", { ascending: false })
          .limit(60),
      ]);

    fail(profileResult.error, "Gagal membaca profil");
    fail(transactionResult.error, "Gagal membaca transaksi");
    fail(budgetResult.error, "Gagal membaca anggaran");
    fail(receiptResult.error, "Gagal membaca nota");
    fail(chatResult.error, "Gagal membaca riwayat chat");

    const profileRow = profileResult.data as {
      id: string;
      full_name: string | null;
      email: string | null;
      currency: string;
      timezone: string;
    };

    const profile: Profile = {
      id: profileRow.id,
      full_name: profileRow.full_name || "Pengguna",
      email: profileRow.email || user.email || "",
      currency: profileRow.currency || "IDR",
      timezone: profileRow.timezone || "Asia/Jakarta",
    };

    const transactions: Transaction[] = ((transactionResult.data ?? []) as Array<{
      id: string;
      title: string;
      amount: number | string;
      type: Transaction["type"];
      method: string;
      source: string;
      notes: string | null;
      occurred_at: string;
      wallet_id: string | null;
      category_id: string | null;
      receipt_id: string | null;
      wallets: unknown;
      categories: unknown;
    }>).map((row) => ({
      id: row.id,
      title: row.title,
      category: relationName(row.categories) ?? "Lainnya",
      category_id: row.category_id,
      date: row.occurred_at,
      amount: Number(row.amount) || 0,
      type: row.type,
      wallet: relationName(row.wallets) ?? "Tunai",
      wallet_id: row.wallet_id,
      method: row.method,
      source: row.source,
      notes: row.notes,
      receipt_id: row.receipt_id,
    }));

    const budgets: Budget[] = ((budgetResult.data ?? []) as Array<{
      id: string;
      category_id: string;
      period: string;
      limit_amount: number | string;
      categories: unknown;
    }>).map((row) => {
      const relation = Array.isArray(row.categories) ? row.categories[0] : row.categories;
      const category = relation as { name?: string; color?: string } | null;
      const budget = {
        id: row.id,
        category_id: row.category_id,
        name: category?.name ?? "Anggaran",
        limit: Number(row.limit_amount) || 0,
        used: 0,
        color: category?.color ?? "#7A1F2B",
        period: row.period,
      };
      budget.used = budgetUsage(budget, transactions);
      return budget;
    });

    const receipts: Receipt[] = ((receiptResult.data ?? []) as Array<{
      id: string;
      file_name: string;
      merchant: string | null;
      total: number | string | null;
      status: string;
      occurred_at: string | null;
      storage_path: string | null;
      mime_type: string | null;
      created_at: string;
    }>).map((row) => ({
      id: row.id,
      file_name: row.file_name,
      merchant: row.merchant,
      total: row.total === null ? null : Number(row.total) || 0,
      status: row.status,
      occurred_at: row.occurred_at,
      storage_path: row.storage_path,
      mime_type: row.mime_type,
      created_at: row.created_at,
    }));

    const messages: ChatMessage[] = ((chatResult.data ?? []) as Array<{
      id: string;
      role: "user" | "assistant";
      content: string;
      drafts: unknown;
      created_at: string;
    }>)
      .slice()
      .reverse()
      .map((row) => ({
        id: row.id,
        role: row.role,
        content: row.content,
        drafts:
          Array.isArray(row.drafts) && row.drafts.length > 0
            ? (row.drafts as DraftTransaction[])
            : null,
        saved: false,
        created_at: row.created_at,
      }));

    const data: DashboardData = {
      profile,
      wallets,
      categories,
      transactions,
      budgets,
      receipts,
      messages,
    };

    return <DashboardApp initialData={data} />;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.";
    console.error("[/dashboard]", error);
    return <SetupNotice message={message} />;
  }
}
