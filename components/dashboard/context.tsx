"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { recognizeImage } from "@/lib/ocr";
import { budgetUsage } from "@/lib/dashboard";
import { todayISO } from "@/lib/format";
import type {
  Budget,
  BudgetInput,
  Category,
  ChatMessage,
  DashboardData,
  DraftTransaction,
  Profile,
  Receipt,
  Transaction,
  TransactionInput,
  Wallet,
  WalletInput,
} from "@/lib/types";

export type BannerTone = "success" | "error" | "info";
export type Banner = { tone: BannerTone; message: string } | null;

export type OcrReview = {
  receiptId: string | null;
  fileName: string;
  merchant: string;
  date: string;
  total: number;
  category: string;
  confidence: number;
  items: { name: string; qty: number; price: number }[];
  previewUrl: string;
};

type BusyState = { key: string; label: string } | null;

type DashboardContextValue = {
  profile: Profile;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  receipts: Receipt[];
  messages: ChatMessage[];
  banner: Banner;
  busy: BusyState;
  setBanner: (banner: Banner) => void;
  notify: (tone: BannerTone, message: string) => void;
  addTransaction: (
    input: TransactionInput,
    source?: string,
    receiptId?: string | null,
  ) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<void>;
  addWallet: (input: WalletInput) => Promise<boolean>;
  updateWallet: (id: string, input: WalletInput) => Promise<boolean>;
  addBudget: (input: BudgetInput) => Promise<boolean>;
  updateBudget: (
    id: string,
    input: { category_id?: string; limit: number },
  ) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<void>;
  updateProfile: (input: {
    full_name: string;
    currency: string;
    timezone: string;
  }) => Promise<boolean>;
  signOut: () => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  confirmDrafts: (messageId: string) => Promise<void>;
  startNewChat: () => void;
  processReceipt: (
    file: File,
    onProgress: (status: string, progress: number) => void,
  ) => Promise<OcrReview | null>;
  markReceiptRecorded: (receiptId: string | null) => Promise<void>;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

const DEFAULT_WALLET: Wallet = {
  id: "",
  name: "Tunai",
  type: "Tunai",
  account_number: "",
  balance: 0,
  tone: "green",
};

const guessWallet = (wallets: Wallet[], name: string) =>
  wallets.find((wallet) => wallet.name.toLowerCase() === name.toLowerCase()) ??
  wallets[0] ??
  DEFAULT_WALLET;

const guessCategory = (categories: Category[], name: string) =>
  categories.find((category) => category.name.toLowerCase() === name.toLowerCase()) ??
  categories[0];

export function DashboardProvider({
  initialData,
  children,
}: {
  initialData: DashboardData;
  children: ReactNode;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [profile, setProfile] = useState<Profile>(initialData.profile);
  const [wallets, setWallets] = useState<Wallet[]>(initialData.wallets);
  const [categories, setCategories] = useState<Category[]>(initialData.categories);
  const [transactions, setTransactions] = useState<Transaction[]>(
    initialData.transactions,
  );
  const [budgets, setBudgets] = useState<Budget[]>(initialData.budgets);
  const [receipts, setReceipts] = useState<Receipt[]>(initialData.receipts);
  const [messages, setMessages] = useState<ChatMessage[]>(initialData.messages);
  const [banner, setBanner] = useState<Banner>(null);
  const [busy, setBusy] = useState<BusyState>(null);

  const notify = useCallback((tone: BannerTone, message: string) => {
    setBanner({ tone, message });
    window.setTimeout(() => {
      setBanner((current) => (current?.message === message ? null : current));
    }, 6000);
  }, []);

  const adjustWalletBalances = useCallback(
    (rows: Array<{ wallet_id: string | null; type: string; amount: number }>, reverse = false) => {
      const deltas = new Map<string, number>();
      for (const row of rows) {
        if (!row.wallet_id) continue;
        const signed =
          row.type === "income" ? row.amount : row.type === "expense" ? -row.amount : 0;
        const delta = reverse ? -signed : signed;
        deltas.set(row.wallet_id, (deltas.get(row.wallet_id) ?? 0) + delta);
      }
      if (deltas.size === 0) return;
      setWallets((current) =>
        current.map((wallet) =>
          deltas.has(wallet.id)
            ? { ...wallet, balance: wallet.balance + (deltas.get(wallet.id) ?? 0) }
            : wallet,
        ),
      );
    },
    [],
  );

  const addTransactions = useCallback(
    async (inputs: TransactionInput[], source = "Manual") => {
      if (inputs.length === 0) return [] as Transaction[];
      setBusy({ key: "transactions", label: "Menyimpan transaksi..." });

      const prepared = inputs.map((input) => {
        const wallet = guessWallet(wallets, input.wallet);
        const category = guessCategory(categories, input.category);
        return {
          row: {
            user_id: profile.id,
            title: input.title.trim().slice(0, 120) || "Transaksi",
            amount: Math.round(input.amount),
            type: input.type,
            method: input.method || "Tunai",
            source,
            notes: input.notes ?? null,
            occurred_at: input.date || todayISO(),
            wallet_id: wallet.id || null,
            category_id: category?.id ?? null,
            receipt_id: input.receipt_id ?? null,
          },
          wallet,
          category,
        };
      });

      const { data, error } = await supabase
        .from("transactions")
        .insert(prepared.map((item) => item.row))
        .select("id,created_at");

      if (error) {
        setBusy(null);
        notify("error", `Gagal menyimpan transaksi: ${error.message}`);
        return [] as Transaction[];
      }

      const insertedRows = (data ?? []) as Array<{ id: string; created_at?: string }>;
      const created: Transaction[] = prepared.map((item, index) => ({
        id: insertedRows[index]?.id ?? `local-${Date.now()}-${index}`,
        title: item.row.title,
        category: item.category?.name ?? "Lainnya",
        category_id: item.row.category_id,
        date: item.row.occurred_at,
        amount: item.row.amount,
        type: item.row.type as Transaction["type"],
        wallet: item.wallet.name,
        wallet_id: item.row.wallet_id,
        method: item.row.method,
        source: item.row.source,
        notes: item.row.notes,
        receipt_id: item.row.receipt_id,
        created_at: insertedRows[index]?.created_at,
      }));

      setTransactions((current) => [...created, ...current]);
      adjustWalletBalances(prepared.map((item) => item.row));
      setBusy(null);
      notify(
        "success",
        created.length === 1
          ? "Transaksi berhasil disimpan."
          : `${created.length} transaksi berhasil disimpan.`,
      );
      return created;
    },
    [adjustWalletBalances, categories, notify, profile.id, supabase, wallets],
  );

  const addTransaction = useCallback(
    async (input: TransactionInput, source = "Manual", receiptId?: string | null) => {
      const created = await addTransactions(
        [{ ...input, receipt_id: receiptId ?? input.receipt_id ?? null }],
        source,
      );
      if (created.length > 0 && receiptId) {
        await supabase
          .from("receipts")
          .update({ status: "recorded" })
          .eq("id", receiptId);
        setReceipts((current) =>
          current.map((receipt) =>
            receipt.id === receiptId ? { ...receipt, status: "recorded" } : receipt,
          ),
        );
      }
      return created.length > 0;
    },
    [addTransactions, supabase],
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const target = transactions.find((tx) => tx.id === id);
      if (!target) return;
      setBusy({ key: "transactions", label: "Menghapus transaksi..." });
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      setBusy(null);
      if (error) {
        notify("error", `Gagal menghapus transaksi: ${error.message}`);
        return;
      }
      setTransactions((current) => current.filter((tx) => tx.id !== id));
      adjustWalletBalances(
        [{ wallet_id: target.wallet_id, type: target.type, amount: target.amount }],
        true,
      );
      notify("success", "Transaksi dihapus dan saldo dompet disesuaikan.");
    },
    [adjustWalletBalances, notify, supabase, transactions],
  );

  const addWallet = useCallback(
    async (input: WalletInput) => {
      if (!input.name.trim()) return false;
      setBusy({ key: "wallet", label: "Menambah dompet..." });
      const { data, error } = await supabase
        .from("wallets")
        .insert({
          user_id: profile.id,
          name: input.name.trim(),
          type: input.type || "Tunai",
          account_number: input.account_number || "",
          balance: Math.round(input.balance) || 0,
          tone: input.tone || "navy",
        })
        .select("id")
        .single();
      setBusy(null);
      if (error) {
        notify("error", `Gagal menambah dompet: ${error.message}`);
        return false;
      }
      setWallets((current) => [
        ...current,
        {
          id: (data as { id: string }).id,
          name: input.name.trim(),
          type: input.type || "Tunai",
          account_number: input.account_number || "",
          balance: Math.round(input.balance) || 0,
          tone: input.tone || "navy",
        },
      ]);
      notify("success", "Dompet baru ditambahkan.");
      return true;
    },
    [notify, profile.id, supabase],
  );

  const updateWallet = useCallback(
    async (id: string, input: WalletInput) => {
      if (!input.name.trim()) return false;
      setBusy({ key: "wallet", label: "Menyimpan dompet..." });
      const { error } = await supabase
        .from("wallets")
        .update({
          name: input.name.trim(),
          type: input.type || "Tunai",
          account_number: input.account_number || "",
          balance: Math.round(input.balance) || 0,
          tone: input.tone || "navy",
        })
        .eq("id", id);
      setBusy(null);
      if (error) {
        notify("error", `Gagal menyimpan dompet: ${error.message}`);
        return false;
      }
      setWallets((current) =>
        current.map((wallet) =>
          wallet.id === id
            ? {
                ...wallet,
                name: input.name.trim(),
                type: input.type || "Tunai",
                account_number: input.account_number || "",
                balance: Math.round(input.balance) || 0,
                tone: input.tone || "navy",
              }
            : wallet,
        ),
      );
      notify("success", "Dompet diperbarui.");
      return true;
    },
    [notify, supabase],
  );

  const addBudget = useCallback(
    async (input: BudgetInput) => {
      const category = categories.find((item) => item.id === input.category_id);
      if (!category) {
        notify("error", "Pilih kategori anggaran terlebih dahulu.");
        return false;
      }
      const duplicate = budgets.some(
        (budget) =>
          budget.category_id === input.category_id && budget.period === input.period,
      );
      if (duplicate) {
        notify("error", `Anggaran ${category.name} untuk periode ini sudah ada.`);
        return false;
      }

      setBusy({ key: "budget", label: "Menyimpan anggaran..." });
      const { data, error } = await supabase
        .from("budgets")
        .insert({
          user_id: profile.id,
          category_id: input.category_id,
          period: input.period,
          limit_amount: Math.round(input.limit),
        })
        .select("id")
        .single();
      setBusy(null);
      if (error) {
        notify("error", `Gagal menyimpan anggaran: ${error.message}`);
        return false;
      }
      const budget: Budget = {
        id: (data as { id: string }).id,
        category_id: input.category_id,
        name: category.name,
        limit: Math.round(input.limit),
        used: budgetUsage({ category_id: input.category_id, period: input.period }, transactions),
        color: category.color,
        period: input.period,
      };
      setBudgets((current) => [...current, budget]);
      notify("success", `Anggaran ${category.name} dibuat.`);
      return true;
    },
    [budgets, categories, notify, profile.id, supabase, transactions],
  );

  const updateBudget = useCallback(
    async (id: string, input: { category_id?: string; limit: number }) => {
      const target = budgets.find((budget) => budget.id === id);
      if (!target) {
        notify("error", "Anggaran tidak ditemukan.");
        return false;
      }
      const category = categories.find(
        (item) => item.id === (input.category_id ?? target.category_id),
      );
      if (!category) {
        notify("error", "Pilih kategori anggaran terlebih dahulu.");
        return false;
      }
      const duplicate = budgets.some(
        (budget) =>
          budget.id !== id &&
          budget.category_id === category.id &&
          budget.period === target.period,
      );
      if (duplicate) {
        notify("error", `Anggaran ${category.name} untuk periode ini sudah ada.`);
        return false;
      }

      setBusy({ key: "budget", label: "Memperbarui anggaran..." });
      const { error } = await supabase
        .from("budgets")
        .update({
          category_id: category.id,
          limit_amount: Math.round(input.limit),
        })
        .eq("id", id);
      setBusy(null);
      if (error) {
        notify("error", `Gagal memperbarui anggaran: ${error.message}`);
        return false;
      }
      setBudgets((current) =>
        current.map((b) =>
          b.id === id
            ? {
                ...b,
                category_id: category.id,
                name: category.name,
                color: category.color,
                limit: Math.round(input.limit),
                used: budgetUsage(
                  { category_id: category.id, period: b.period },
                  transactions,
                ),
              }
            : b,
        ),
      );
      notify("success", "Anggaran diperbarui.");
      return true;
    },
    [budgets, categories, notify, supabase, transactions],
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      setBusy({ key: "budget", label: "Menghapus anggaran..." });
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      setBusy(null);
      if (error) {
        notify("error", `Gagal menghapus anggaran: ${error.message}`);
        return;
      }
      setBudgets((current) => current.filter((budget) => budget.id !== id));
      notify("success", "Anggaran dihapus.");
    },
    [notify, supabase],
  );

  const updateProfile = useCallback(
    async (input: { full_name: string; currency: string; timezone: string }) => {
      if (!input.full_name.trim()) {
        notify("error", "Nama lengkap tidak boleh kosong.");
        return false;
      }
      setBusy({ key: "profile", label: "Menyimpan profil..." });
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: input.full_name.trim(),
          currency: input.currency,
          timezone: input.timezone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id);
      setBusy(null);
      if (error) {
        notify("error", `Gagal menyimpan profil: ${error.message}`);
        return false;
      }
      setProfile((current) => ({ ...current, ...input, full_name: input.full_name.trim() }));
      notify("success", "Profil diperbarui.");
      return true;
    },
    [notify, profile.id, supabase],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }, [router, supabase]);

  const sendMessage = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message) return;

      const history = messages.slice(-8).map((item) => ({
        role: item.role,
        text: item.content,
      }));
      const userMessage: ChatMessage = {
        id: `local-user-${Date.now()}`,
        role: "user",
        content: message,
        created_at: new Date().toISOString(),
      };

      setMessages((current) => [...current, userMessage]);
      setBusy({ key: "chat", label: "Fintrack AI sedang berpikir..." });

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, history }),
        });
        const payload = (await response.json().catch(() => ({}))) as {
          reply?: string;
          transactions?: DraftTransaction[];
          messageId?: string | null;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(payload.error || "Asisten AI sedang tidak tersedia.");
        }

        setMessages((current) => [
          ...current,
          {
            id: payload.messageId || `local-ai-${Date.now()}`,
            role: "assistant",
            content: payload.reply || "Baik, ada lagi yang bisa saya bantu?",
            drafts:
              Array.isArray(payload.transactions) && payload.transactions.length > 0
                ? payload.transactions
                : null,
            saved: false,
            created_at: new Date().toISOString(),
          },
        ]);
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Gagal menghubungi asisten.";
        notify("error", detail);
        setMessages((current) => [
          ...current,
          {
            id: `local-ai-error-${Date.now()}`,
            role: "assistant",
            content: `Maaf, saya belum bisa memproses pesan ini. ${detail}`,
            created_at: new Date().toISOString(),
          },
        ]);
      } finally {
        setBusy(null);
      }
    },
    [messages, notify],
  );

  const confirmDrafts = useCallback(
    async (messageId: string) => {
      const message = messages.find((item) => item.id === messageId);
      if (!message?.drafts || message.drafts.length === 0) return;
      const created = await addTransactions(
        message.drafts.map((draft) => ({ ...draft })),
        "Chat",
      );
      if (created.length > 0) {
        setMessages((current) =>
          current.map((item) =>
            item.id === messageId ? { ...item, saved: true } : item,
          ),
        );
        if (!messageId.startsWith("local-") && !messageId.startsWith("greeting")) {
          await supabase
            .from("chat_messages")
            .update({ drafts: null })
            .eq("id", messageId);
        }
      }
    },
    [addTransactions, messages, supabase],
  );

  const startNewChat = useCallback(() => {
    setMessages([]);
    setBanner(null);
  }, []);

  const processReceipt = useCallback(
    async (file: File, onProgress: (status: string, progress: number) => void) => {
      setBusy({ key: "receipt", label: "Membaca nota..." });
      try {
        onProgress("Membaca teks dari gambar...", 0.1);
        const text = await recognizeImage(file, (percent) => {
          onProgress(
            "Membaca teks dari gambar...",
            0.1 + Math.min(1, Math.max(0, percent / 100)) * 0.6,
          );
        });

        if (text.trim().length < 5) {
          throw new Error(
            "Teks nota tidak terbaca. Coba foto ulang dengan pencahayaan lebih baik.",
          );
        }

        onProgress("Merapikan data dengan Gemini...", 0.8);
        const parseResponse = await fetch("/api/ocr/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const parsed = (await parseResponse.json().catch(() => ({}))) as {
          merchant?: string;
          date?: string;
          total?: number;
          category?: string;
          confidence?: number;
          items?: { name: string; qty: number; price: number }[];
          error?: string;
        };
        if (!parseResponse.ok) {
          throw new Error(parsed.error || "Gagal merapikan hasil OCR.");
        }

        onProgress("Menyimpan dokumen nota...", 0.92);
        const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const storagePath = `${profile.id}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${extension}`;
        let uploadedPath: string | null = null;
        const upload = await supabase.storage
          .from("receipts")
          .upload(storagePath, file, { contentType: file.type, upsert: false });
        if (upload.error) {
          notify(
            "info",
            "Hasil OCR tetap dipakai, tetapi foto tidak terunggah ke storage. Pastikan bucket 'receipts' sudah dibuat.",
          );
        } else {
          uploadedPath = storagePath;
        }

        const merchant = String(parsed.merchant || "Nota belanja").slice(0, 120);
        const date = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date))
          ? String(parsed.date)
          : todayISO();
        const total = Math.max(0, Math.round(Number(parsed.total) || 0));

        let receiptId: string | null = null;
        const insertReceipt = await supabase
          .from("receipts")
          .insert({
            user_id: profile.id,
            storage_path: uploadedPath,
            file_name: file.name,
            mime_type: file.type,
            ocr_text: text.slice(0, 20000),
            merchant,
            total,
            status: "processed",
            occurred_at: date,
          })
          .select("id,created_at")
          .single();

        if (insertReceipt.error) {
          notify(
            "info",
            `Nota tidak tercatat di riwayat: ${insertReceipt.error.message}`,
          );
        } else if (insertReceipt.data) {
          const row = insertReceipt.data as { id: string; created_at: string };
          receiptId = row.id;
          setReceipts((current) => [
            {
              id: row.id,
              file_name: file.name,
              merchant,
              total,
              status: "processed",
              occurred_at: date,
              storage_path: uploadedPath,
              mime_type: file.type,
              created_at: row.created_at,
            },
            ...current,
          ]);
        }

        onProgress("Selesai.", 1);
        setBusy(null);
        return {
          receiptId,
          fileName: file.name,
          merchant,
          date,
          total,
          category: String(parsed.category || "Lainnya"),
          confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
          items: Array.isArray(parsed.items) ? parsed.items.slice(0, 40) : [],
          previewUrl: URL.createObjectURL(file),
        } satisfies OcrReview;
      } catch (error) {
        setBusy(null);
        const detail =
          error instanceof Error ? error.message : "Gagal memproses nota.";
        notify("error", detail);
        return null;
      }
    },
    [notify, profile.id, supabase],
  );

  const markReceiptRecorded = useCallback(
    async (receiptId: string | null) => {
      if (!receiptId) return;
      await supabase.from("receipts").update({ status: "recorded" }).eq("id", receiptId);
      setReceipts((current) =>
        current.map((receipt) =>
          receipt.id === receiptId ? { ...receipt, status: "recorded" } : receipt,
        ),
      );
    },
    [supabase],
  );

  const value: DashboardContextValue = {
    profile,
    wallets,
    categories,
    transactions,
    budgets,
    receipts,
    messages,
    banner,
    busy,
    setBanner,
    notify,
    addTransaction,
    deleteTransaction,
    addWallet,
    updateWallet,
    addBudget,
    updateBudget,
    deleteBudget,
    updateProfile,
    signOut,
    sendMessage,
    confirmDrafts,
    startNewChat,
    processReceipt,
    markReceiptRecorded,
  };

  return (
    <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard harus dipakai di dalam DashboardProvider.");
  }
  return context;
}
