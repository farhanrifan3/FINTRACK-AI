// LEGACY: single-file dashboard integration kept for reference.
// The active dashboard is in components/dashboard/* and app/dashboard/page.tsx.
// @ts-nocheck

"use client";

import { useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, MessageCircle, ArrowLeftRight, ChartNoAxesCombined, ReceiptText,
  Wallet, Target, FileBarChart, Settings, Bell, Search, Plus, ArrowUpRight,
  ArrowDownRight, TrendingUp, TrendingDown, MoreHorizontal, Paperclip,
  Mic, Send, Bot, Sparkles, ChevronDown, CalendarDays, Filter, Download, Eye, EyeOff,
  Menu, X, ShoppingBag, Utensils, Fuel, Wifi, BriefcaseBusiness, Check,
  Trash2, Camera, CircleHelp, LogOut, CreditCard, Banknote, Upload, FileImage,
  Loader2, ScanLine,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { rupiah as money, todayISO, formatDate } from "@/lib/format";
import { recognizeImage } from "@/lib/ocr";
import type {
  Budget, Category, ChatMessage, ParsedReceipt, Profile, Receipt, Transaction, Wallet,
} from "@/lib/types";

type Page =
  | "Dashboard" | "AI Assistant" | "Transaksi" | "Analitik" | "Bukti Nota"
  | "Dompet & Rekening" | "Anggaran" | "Laporan" | "Pengaturan";

const navItems = [
  { name: "Dashboard" as Page, icon: LayoutDashboard, group: "MENU UTAMA" },
  { name: "AI Assistant" as Page, icon: MessageCircle, group: "MENU UTAMA" },
  { name: "Transaksi" as Page, icon: ArrowLeftRight, group: "MENU UTAMA" },
  { name: "Analitik" as Page, icon: ChartNoAxesCombined, group: "MENU UTAMA" },
  { name: "Bukti Nota" as Page, icon: ReceiptText, group: "KEUANGAN" },
  { name: "Dompet & Rekening" as Page, icon: Wallet, group: "KEUANGAN" },
  { name: "Anggaran" as Page, icon: Target, group: "KEUANGAN" },
  { name: "Laporan" as Page, icon: FileBarChart, group: "LAINNYA" },
  { name: "Pengaturan" as Page, icon: Settings, group: "LAINNYA" },
];

const PALETTE = ["#7A1F2B", "#5B8DEF", "#E6A23C", "#9B83D5", "#E27A9A", "#2F8F83", "#C2703D", "#9AA7B7"];

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "FN";

const monthKey = (iso: string) => (iso || "").slice(0, 7);

const monthLabel = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, 1).toLocaleDateString("id-ID", {
    month: "short",
    year: "2-digit",
  });
};

function buildCashflow(transactions: Transaction[], period: string) {
  const now = new Date();
  const buckets: { label: string; start: Date; end: Date }[] = [];

  if (period === "Tahunan") {
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i * 12, 1);
      const end = new Date(start.getFullYear() + 1, start.getMonth(), 1);
      buckets.push({ label: String(start.getFullYear()), start, end });
    }
  } else if (period === "Bulanan") {
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      buckets.push({ label: monthLabel(`${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`), start, end });
    }
  } else if (period === "Mingguan") {
    for (let i = 7; i >= 0; i--) {
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7 + 1);
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 7);
      buckets.push({ label: `${end.getDate()}/${end.getMonth() + 1}`, start, end });
    }
  } else {
    for (let i = 6; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
      buckets.push({
        label: start.toLocaleDateString("id-ID", { weekday: "short" }),
        start,
        end,
      });
    }
  }

  return buckets.map(({ label, start, end }) => {
    const inRange = transactions.filter((t) => {
      const date = new Date(t.date + "T00:00:00");
      return date >= start && date < end;
    });
    return {
      day: label,
      income: inRange.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
      expense: inRange.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
    };
  });
}

function categoryBreakdown(transactions: Transaction[], categories: Category[], month: string) {
  const totals = new Map<string, number>();
  transactions
    .filter((t) => t.type === "expense" && monthKey(t.date) === month)
    .forEach((t) => totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount));
  return [...totals.entries()]
    .map(([name, value], i) => ({
      name,
      value,
      color: categories.find((c) => c.name === name)?.color ?? PALETTE[i % PALETTE.length],
    }))
    .sort((a, b) => b.value - a.value);
}

function Sidebar({
  page, setPage, profile, mobileOpen, closeMobile, onLogout,
}: {
  page: Page;
  setPage: (p: Page) => void;
  profile: Profile;
  mobileOpen: boolean;
  closeMobile: () => void;
  onLogout: () => void;
}) {
  return (
    <>
      {mobileOpen && <div className="mobile-scrim" onClick={closeMobile} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Wallet size={21} /></div>
          <div>
            <div className="brand-name">FINTRACK<span> AI</span></div>
            <div className="brand-caption">PERSONAL FINANCE</div>
          </div>
          <button className="icon-btn mobile-close" onClick={closeMobile}><X size={18} /></button>
        </div>
        <div className="workspace">
          <div className="workspace-avatar">{initials(profile.full_name)}</div>
          <div className="workspace-copy">
            <b>Personal workspace</b>
            <small>Akun aktif</small>
          </div>
          <ChevronDown size={15} />
        </div>
        {["MENU UTAMA", "KEUANGAN", "LAINNYA"].map((group) => (
          <div className="nav-group" key={group}>
            <div className="nav-label">{group}</div>
            {navItems.filter((n) => n.group === group).map((item) => (
              <button
                key={item.name}
                onClick={() => { setPage(item.name); closeMobile(); }}
                className={`nav-link ${page === item.name ? "active" : ""}`}
              >
                <item.icon size={18} />
                <span>{item.name}</span>
                {item.name === "AI Assistant" && <span className="nav-new">AI</span>}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17} /></div>
            <b>Butuh bantuan?</b>
            <p>Pelajari cara mengelola keuangan dengan AI.</p>
            <button onClick={() => setPage("AI Assistant")}>Tanya Fintrack <ArrowUpRight size={13} /></button>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">{initials(profile.full_name)}</div>
            <div className="profile-info">
              <b>{profile.full_name}</b>
              <small>{profile.email}</small>
            </div>
            <button className="icon-btn" title="Keluar" onClick={onLogout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}

function Header({ page, onMenu, profile }: { page: Page; onMenu: () => void; profile: Profile }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-toggle" onClick={onMenu}><Menu size={20} /></button>
        <div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div>
      </div>
      <div className="topbar-actions">
        <div className="search-box">
          <Search size={16} />
          <input placeholder="Cari transaksi, kategori..." />
          <kbd>⌘ K</kbd>
        </div>
        <button className="icon-btn notification"><Bell size={18} /><i /></button>
        <div className="top-avatar" title={profile.email}>{initials(profile.full_name)}</div>
      </div>
    </header>
  );
}

function PeriodTabs({ period, setPeriod }: { period: string; setPeriod: (v: string) => void }) {
  return (
    <div className="period-tabs">
      {["Harian", "Mingguan", "Bulanan", "Tahunan"].map((p) => (
        <button key={p} className={period === p ? "selected" : ""} onClick={() => setPeriod(p)}>{p}</button>
      ))}
    </div>
  );
}

function StatCard({
  title, value, change, positive, icon: Icon, tone, sub,
}: {
  title: string; value: string; change: string; positive: boolean;
  icon: any; tone: string; sub: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <span className={`stat-icon ${tone}`}><Icon size={18} /></span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-bottom">
        <span className={positive ? "change-positive" : "change-negative"}>
          {positive ? <TrendingUp size={13} /> : <TrendingDown size={13} />} {change}
        </span>
        <span>{sub}</span>
      </div>
    </div>
  );
}

function CashflowChart({ data }: { data: { day: string; income: number; expense: number }[] }) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={255}>
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#237A65" stopOpacity={0.19} />
              <stop offset="100%" stopColor="#237A65" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E58A72" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#E58A72" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#EEF1F5" vertical={false} />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#8995A5", fontSize: 11 }} dy={9} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8995A5", fontSize: 10 }} tickFormatter={(v) => `${(Number(v) / 1000000).toFixed(1)}jt`} />
          <Tooltip formatter={(v: any) => money(Number(v))} contentStyle={{ border: "1px solid #E9EDF2", borderRadius: 12, fontSize: 12 }} />
          <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#237A65" strokeWidth={2.5} fill="url(#incomeFill)" />
          <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#E58A72" strokeWidth={2.5} fill="url(#expenseFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function TransactionTable({ transactions }: { transactions: Transaction[] }) {
  const iconFor = (category: string) =>
    category === "Makanan" ? Utensils
      : category === "Transportasi" ? Fuel
        : category === "Tagihan" ? Wifi
          : category === "Honorarium" || category === "Proyek" ? BriefcaseBusiness
            : ShoppingBag;

  return (
    <div className="table-scroll">
      <table className="transaction-table">
        <thead>
          <tr>
            <th>TRANSAKSI</th><th>KATEGORI</th><th>TANGGAL</th><th>DOMPET</th><th>NOMINAL</th><th />
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => {
            const Icon = iconFor(t.category);
            return (
              <tr key={t.id}>
                <td>
                  <div className="transaction-name">
                    <span className={`transaction-icon ${t.type}`}><Icon size={17} /></span>
                    <div><b>{t.title}</b><small>{t.source}</small></div>
                  </div>
                </td>
                <td><span className="category-pill">{t.category}</span></td>
                <td>{formatDate(t.date)}</td>
                <td>{t.wallet}</td>
                <td className={t.type === "income" ? "amount-income" : "amount-expense"}>
                  {t.type === "income" ? "+" : "−"}{money(t.amount)}
                </td>
                <td><button className="icon-btn small"><MoreHorizontal size={17} /></button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {transactions.length === 0 && (
        <div className="empty-state">Belum ada transaksi. Tambahkan lewat chat, OCR nota, atau form manual.</div>
      )}
    </div>
  );
}

function Dashboard({
  transactions, wallets, categories, profile, setPage,
}: {
  transactions: Transaction[]; wallets: Wallet[]; categories: Category[];
  profile: Profile; setPage: (p: Page) => void;
}) {
  const [period, setPeriod] = useState("Bulanan");
  const month = new Date().toISOString().slice(0, 7);

  const income = transactions
    .filter((t) => t.type === "income" && monthKey(t.date) === month)
    .reduce((s, t) => s + t.amount, 0);
  const expense = transactions
    .filter((t) => t.type === "expense" && monthKey(t.date) === month)
    .reduce((s, t) => s + t.amount, 0);

  const walletBalances = wallets.map((w) => {
    const net = transactions
      .filter((t) => t.wallet === w.name && t.type !== "transfer")
      .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
    return { ...w, current: w.balance + net };
  });
  const totalBalance = walletBalances.reduce((s, w) => s + w.current, 0);

  const cashflow = useMemo(() => buildCashflow(transactions, period), [transactions, period]);
  const breakdown = categoryBreakdown(transactions, categories, month);
  const monthExpense = breakdown.reduce((s, c) => s + c.value, 0);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SELAMAT DATANG KEMBALI</div>
          <h1>Hai, {profile.full_name.split(" ")[0]}</h1>
          <p>Pantau kondisi keuanganmu dalam satu tempat.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setPage("AI Assistant")}>
          <MessageCircle size={16} /> Catat dengan AI
        </button>
      </div>

      <div className="balance-card">
        <div className="balance-orb orb-one" /><div className="balance-orb orb-two" />
        <div className="balance-top">
          <div>
            <span className="balance-label">TOTAL SALDO</span>
            <div className="balance-number">{money(totalBalance)}</div>
          </div>
          <button className="balance-eye"><Eye size={17} /></button>
        </div>
        <div className="balance-bottom">
          <div><span><ArrowUpRight size={14} /> Total pemasukan</span><b>{money(income)}</b></div>
          <div><span><ArrowDownRight size={14} /> Total pengeluaran</span><b>{money(expense)}</b></div>
          <div className="balance-period">Bulan ini</div>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard title="Total pemasukan" value={money(income)} change="bulan ini" positive icon={TrendingUp} tone="green" sub="dari transaksi tercatat" />
        <StatCard title="Total pengeluaran" value={money(expense)} change="bulan ini" positive={false} icon={TrendingDown} tone="orange" sub="dari transaksi tercatat" />
        <StatCard title="Arus kas bersih" value={money(income - expense)} change="bulan ini" positive={income - expense >= 0} icon={Wallet} tone="blue" sub="pemasukan − pengeluaran" />
        <StatCard title="Total transaksi" value={`${transactions.length} transaksi`} change="tersimpan" positive icon={ArrowLeftRight} tone="purple" sub="di database" />
      </div>

      <div className="dashboard-grid">
        <section className="panel cashflow-panel">
          <div className="panel-heading">
            <div><h2>Arus kas</h2><p>Perbandingan uang masuk dan keluar</p></div>
            <PeriodTabs period={period} setPeriod={setPeriod} />
          </div>
          <div className="chart-legend">
            <span><i className="dot income-dot" /> Pemasukan</span>
            <span><i className="dot expense-dot" /> Pengeluaran</span>
          </div>
          <CashflowChart data={cashflow} />
        </section>
        <section className="panel category-panel">
          <div className="panel-heading">
            <div><h2>Pengeluaran per kategori</h2><p>Distribusi pengeluaran bulan ini</p></div>
            <button className="icon-btn"><MoreHorizontal size={19} /></button>
          </div>
          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={breakdown.length ? breakdown : [{ name: "Belum ada", value: 1, color: "#eef1f4" }]} dataKey="value" nameKey="name" innerRadius={57} outerRadius={82} paddingAngle={3} stroke="none">
                  {(breakdown.length ? breakdown : [{ name: "Belum ada", value: 1, color: "#eef1f4" }]).map((c, i) => (
                    <Cell key={i} fill={c.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => money(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <b>{monthExpense ? `${(monthExpense / 1000000).toFixed(2)}jt` : "Rp 0"}</b>
              <span>Total keluar</span>
            </div>
          </div>
          <div className="category-legend">
            {breakdown.slice(0, 5).map((c) => (
              <div key={c.name}>
                <span><i className="dot" style={{ background: c.color }} />{c.name}</span>
                <b>{monthExpense ? Math.round((c.value / monthExpense) * 100) : 0}%</b>
              </div>
            ))}
            {breakdown.length === 0 && <div><span>Belum ada pengeluaran</span><b>0%</b></div>}
          </div>
          <button className="text-link" onClick={() => setPage("Analitik")}>
            Lihat analitik lengkap <ArrowUpRight size={14} />
          </button>
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div><h2>Transaksi terbaru</h2><p>Aktivitas keuangan terakhir</p></div>
          <button className="text-link" onClick={() => setPage("Transaksi")}>Lihat semua <ArrowUpRight size={14} /></button>
        </div>
        <TransactionTable transactions={transactions.slice(0, 5)} />
      </section>
    </div>
  );
}

function ChatPage({
  profile, initialMessages, onSaveDrafts,
}: {
  profile: Profile;
  initialMessages: ChatMessage[];
  onSaveDrafts: (drafts: Transaction[], messageId?: string) => Promise<boolean>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages.length
      ? initialMessages
      : [{
          id: "greeting",
          role: "assistant",
          content: `Halo, ${profile.full_name.split(" ")[0]}! 👋 Saya Fintrack AI. Ceritakan transaksi atau tanyakan kondisi keuanganmu — saya bisa membaca data akunmu secara langsung.`,
        }],
  );
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const append = (message: ChatMessage) => setMessages((m) => [...m, message]);

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || sending) return;
    setInput("");
    append({ id: uid(), role: "user", content: text });
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menghubungi AI.");

      const drafts: Transaction[] = (data.transactions ?? []).map((d: any) => ({
        id: uid(),
        title: d.title,
        category: d.category,
        date: d.date,
        amount: Number(d.amount),
        type: d.type,
        wallet: d.wallet,
        method: d.method,
        source: "Chat",
      }));

      append({
        id: uid(),
        role: "assistant",
        content: data.reply,
        drafts: drafts.length ? drafts : undefined,
      });
    } catch (error) {
      append({
        id: uid(),
        role: "assistant",
        content: `Maaf, terjadi kendala: ${error instanceof Error ? error.message : "tidak diketahui"}.`,
      });
    } finally {
      setSending(false);
    }
  };

  const upload = async (file?: File) => {
    if (!file || sending) return;
    append({ id: uid(), role: "user", content: `📎 Mengunggah nota: ${file.name}` });
    setSending(true);
    try {
      const text = await recognizeImage(file);
      if (!text.trim()) throw new Error("Teks pada gambar tidak terbaca. Coba foto lebih jelas.");
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Berikut hasil OCR dari nota "${file.name}". Ekstrak transaksinya:\n\n${text}`,
          history: [],
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memproses nota.");

      const drafts: Transaction[] = (data.transactions ?? []).map((d: any) => ({
        id: uid(),
        title: d.title,
        category: d.category,
        date: d.date,
        amount: Number(d.amount),
        type: d.type,
        wallet: d.wallet,
        method: d.method,
        source: "Nota",
      }));

      append({
        id: uid(),
        role: "assistant",
        content: data.reply,
        drafts: drafts.length ? drafts : undefined,
      });
    } catch (error) {
      append({
        id: uid(),
        role: "assistant",
        content: `OCR gagal: ${error instanceof Error ? error.message : "tidak diketahui"}.`,
      });
    } finally {
      setSending(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const confirm = async (message: ChatMessage) => {
    if (!message.drafts || savingId) return;
    setSavingId(message.id);
    const ok = await onSaveDrafts(message.drafts, message.id);
    if (ok) {
      setMessages((list) =>
        list.map((m) => (m.id === message.id ? { ...m, saved: true } : m)),
      );
    }
    setSavingId(null);
  };

  return (
    <div className="chat-layout">
      <div className="chat-main">
        <div className="page-heading chat-heading">
          <div>
            <div className="eyebrow">FINANCIAL ASSISTANT</div>
            <h1>AI Assistant</h1>
            <p>Catat dan pahami keuanganmu lewat percakapan.</p>
          </div>
          <button className="btn btn-outline" onClick={() => setMessages([{ id: uid(), role: "assistant", content: "Percakapan baru dimulai. Ada transaksi atau pertanyaan keuangan yang ingin kamu bahas?" }])}>
            + Chat baru
          </button>
        </div>

        <div className="chat-window">
          <div className="chat-date">HARI INI · {formatDate(todayISO()).toUpperCase()}</div>
          {messages.map((m) => (
            <div key={m.id} className={`message-row ${m.role}`}>
              <div className={`chat-avatar ${m.role}`}>
                {m.role === "assistant" ? <Bot size={18} /> : initials(profile.full_name)}
              </div>
              <div className="message-content">
                <div className="message-author">
                  {m.role === "assistant" ? "Fintrack AI" : "Kamu"}
                  <span>{m.role === "assistant" ? "Gemini" : "kamu"}</span>
                </div>
                <div className="message-bubble">{m.content}</div>
                {m.drafts && (
                  <div className="draft-card">
                    <div className="draft-title">
                      <Sparkles size={15} /> Draft transaksi terdeteksi <span>PERIKSA</span>
                    </div>
                    {m.drafts.map((d) => (
                      <div className="draft-line" key={d.id}>
                        <div><b>{d.title}</b><small>{d.category} · {formatDate(d.date)} · {d.wallet}</small></div>
                        <strong className={d.type === "income" ? "amount-income" : "amount-expense"}>
                          {d.type === "income" ? "+" : "−"}{money(d.amount)}
                        </strong>
                      </div>
                    ))}
                    <div className="draft-total">
                      <span>Total bersih</span>
                      <b>{money(m.drafts.reduce((s, d) => s + (d.type === "income" ? d.amount : -d.amount), 0))}</b>
                    </div>
                    {m.saved ? (
                      <div className="draft-note" style={{ color: "#237a65", fontWeight: 700 }}>
                        ✓ Tersimpan di database
                      </div>
                    ) : (
                      <button className="btn btn-primary full" onClick={() => confirm(m)} disabled={savingId === m.id}>
                        {savingId === m.id ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                        {savingId === m.id ? " Menyimpan..." : " Konfirmasi dan simpan"}
                      </button>
                    )}
                    <small className="draft-note">Draft dibuat oleh AI. Periksa sebelum menyimpan.</small>
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="message-row assistant">
              <div className="chat-avatar assistant"><Bot size={18} /></div>
              <div className="message-content">
                <div className="message-bubble">Sedang berpikir…</div>
              </div>
            </div>
          )}
          <div className="suggestions">
            <span>Coba tanyakan:</span>
            {["Berapa saldo saya?", "Analisis pengeluaran bulan ini", "Catat makan 25 ribu"].map((s) => (
              <button key={s} onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        </div>

        <div className="chat-composer">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
          <div className="composer-tools">
            <button className="icon-btn" title="Unggah nota (OCR)" onClick={() => fileRef.current?.click()}><Paperclip size={18} /></button>
            <button className="icon-btn" title="Kamera" onClick={() => fileRef.current?.click()}><Camera size={18} /></button>
            <button className="icon-btn" title="Input suara (segera)"><Mic size={18} /></button>
          </div>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
            placeholder="Ceritakan transaksi atau tanyakan kondisi keuanganmu..."
          />
          <button className="send-btn" onClick={() => send()} disabled={sending}>
            {sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
          </button>
        </div>
        <div className="composer-foot">
          Fintrack AI dapat membuat kesalahan. Periksa kembali setiap transaksi sebelum menyimpan.
        </div>
      </div>

      <aside className="chat-aside">
        <div className="assistant-profile">
          <div className="assistant-orb"><Bot size={26} /><i /></div>
          <h3>Fintrack AI</h3>
          <p>Asisten keuangan personal</p>
          <span className="online-label"><i /> Terhubung ke Gemini</span>
        </div>
        <div className="aside-divider" />
        <h4>Kemampuan AI</h4>
        {[
          { icon: MessageCircle, title: "Input lewat chat", desc: "Catat transaksi dengan bahasa natural." },
          { icon: ReceiptText, title: "Baca foto nota", desc: "OCR di perangkat + ekstraksi AI." },
          { icon: ChartNoAxesCombined, title: "Analisis keuangan", desc: "Tanya tren dan kebiasaan belanja." },
          { icon: Sparkles, title: "Kategorisasi otomatis", desc: "Kelompokkan transaksi secara cerdas." },
        ].map((x) => (
          <div className="capability" key={x.title}>
            <x.icon size={17} />
            <div><b>{x.title}</b><small>{x.desc}</small></div>
          </div>
        ))}
        <div className="aside-tip">
          <Sparkles size={16} />
          <div><b>Tips</b><p>Coba tulis beberapa transaksi sekaligus — saya akan memisahkannya.</p></div>
        </div>
      </aside>
    </div>
  );
}

function TransactionsPage({
  transactions, categories, wallets, onAdd,
}: {
  transactions: Transaction[]; categories: Category[]; wallets: Wallet[];
  onAdd: (t: Transaction) => Promise<boolean>;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState(categories[0]?.name ?? "Makanan");
  const [wallet, setWallet] = useState(wallets[0]?.name ?? "Tunai");
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState("Tunai");

  const month = new Date().toISOString().slice(0, 7);
  const income = transactions.filter((t) => t.type === "income" && monthKey(t.date) === month).reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense" && monthKey(t.date) === month).reduce((s, t) => s + t.amount, 0);

  const filtered = transactions.filter((t) =>
    (filter === "Semua" || t.type === (filter === "Pemasukan" ? "income" : "expense")) &&
    `${t.title} ${t.category} ${t.wallet}`.toLowerCase().includes(query.toLowerCase()),
  );

  const add = async () => {
    const nominal = Number(amount);
    if (!title.trim() || !nominal) return;
    setSaving(true);
    const ok = await onAdd({
      id: uid(), title: title.trim(), category, date, amount: nominal,
      type, wallet, method, source: "Manual",
    });
    setSaving(false);
    if (ok) {
      setShowForm(false);
      setTitle(""); setAmount("");
    }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MANAJEMEN KEUANGAN</div>
          <h1>Transaksi</h1>
          <p>Kelola seluruh pemasukan dan pengeluaranmu.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Tambah transaksi</button>
      </div>
      <div className="stat-grid compact-stats">
        <StatCard title="Pemasukan" value={money(income)} change="bulan ini" positive icon={TrendingUp} tone="green" sub="tercatat" />
        <StatCard title="Pengeluaran" value={money(expense)} change="bulan ini" positive={false} icon={TrendingDown} tone="orange" sub="tercatat" />
        <StatCard title="Transaksi" value={`${transactions.length} catatan`} change="tersimpan" positive icon={ArrowLeftRight} tone="blue" sub="di database" />
      </div>
      <section className="panel">
        <div className="transaction-toolbar">
          <div className="filter-tabs">
            {["Semua", "Pemasukan", "Pengeluaran"].map((f) => (
              <button className={filter === f ? "selected" : ""} key={f} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
          <div className="toolbar-right">
            <div className="search-box">
              <Search size={15} />
              <input placeholder="Cari transaksi..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <button className="btn btn-outline"><Filter size={15} /> Filter</button>
            <button
              className="btn btn-outline"
              onClick={() => {
                const csv = ["Tanggal,Judul,Kategori,Dompet,Tipe,Nominal", ...filtered.map((t) => [t.date, `"${t.title}"`, t.category, t.wallet, t.type, t.amount].join(","))].join("\n");
                const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
                const a = document.createElement("a");
                a.href = url; a.download = "fintrack-transaksi.csv"; a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download size={15} /> Ekspor
            </button>
          </div>
        </div>
        <TransactionTable transactions={filtered} />
        {filtered.length === 0 && <div className="empty-state">Tidak ada transaksi yang cocok.</div>}
      </section>

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div><h2>Tambah transaksi</h2><p>Catat pemasukan atau pengeluaran secara manual.</p></div>
              <button className="icon-btn" onClick={() => setShowForm(false)}><X size={19} /></button>
            </div>
            <div className="form-tabs">
              <button className={type === "expense" ? "active expense-tab" : ""} onClick={() => setType("expense")}>Pengeluaran</button>
              <button className={type === "income" ? "active income-tab" : ""} onClick={() => setType("income")}>Pemasukan</button>
            </div>
            <label>Nama transaksi
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Makan siang" />
            </label>
            <label>Nominal (Rp)
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50000" />
            </label>
            <label>Kategori
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Dompet
              <select value={wallet} onChange={(e) => setWallet(e.target.value)}>
                {wallets.map((w) => <option key={w.id}>{w.name}</option>)}
              </select>
            </label>
            <label>Tanggal
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label>Metode
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                {["Tunai", "Debit", "Transfer", "QRIS", "E-wallet"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowForm(false)}>Batal</button>
              <button className="btn btn-primary" onClick={add} disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : "Simpan transaksi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AnalyticsPage({ transactions, categories }: { transactions: Transaction[]; categories: Category[] }) {
  const [period, setPeriod] = useState("Bulanan");
  const [tab, setTab] = useState("Ringkasan");
  const month = new Date().toISOString().slice(0, 7);

  const income = transactions.filter((t) => t.type === "income" && monthKey(t.date) === month).reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense" && monthKey(t.date) === month).reduce((s, t) => s + t.amount, 0);
  const breakdown = categoryBreakdown(transactions, categories, month);

  const now = new Date();
  const trend = Array.from({ length: 6 }, (_, index) => {
    const i = 5 - index;
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
    const total = transactions
      .filter((t) => t.type === "expense" && new Date(t.date + "T00:00:00") >= start && new Date(t.date + "T00:00:00") < end)
      .reduce((s, t) => s + t.amount, 0);
    return { m: monthLabel(key), v: Number((total / 1000000).toFixed(2)) };
  });

  const frequency = new Map<string, number>();
  transactions.filter((t) => t.type === "expense").forEach((t) => frequency.set(t.title, (frequency.get(t.title) ?? 0) + 1));
  const items = [...frequency.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const top = breakdown[0];
  const savingRatio = income ? Math.round(((income - expense) / income) * 100) : 0;

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">INSIGHT KEUANGAN</div>
          <h1>Analitik</h1>
          <p>Pahami pola pemasukan dan pengeluaranmu.</p>
        </div>
        <button className="btn btn-outline"><Download size={16} /> Unduh laporan</button>
      </div>
      <div className="analytics-controls">
        <PeriodTabs period={period} setPeriod={setPeriod} />
        <button className="btn btn-outline"><CalendarDays size={15} /> {formatDate(todayISO())} <ChevronDown size={14} /></button>
      </div>
      <div className="analytics-tabs">
        {["Ringkasan", "Arus kas", "Kategori", "Barang", "Perbandingan"].map((t) => (
          <button className={tab === t ? "active" : ""} key={t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      <div className="stat-grid">
        <StatCard title="Total pemasukan" value={money(income)} change="bulan ini" positive icon={TrendingUp} tone="green" sub="vs periode lalu" />
        <StatCard title="Total pengeluaran" value={money(expense)} change="bulan ini" positive={false} icon={TrendingDown} tone="orange" sub="vs periode lalu" />
        <StatCard title="Rata-rata harian" value={money(Math.round(expense / Math.max(new Date().getDate(), 1)))} change="hari ini" positive icon={CalendarDays} tone="blue" sub="pengeluaran" />
        <StatCard title="Rasio menabung" value={`${savingRatio}%`} change="bulan ini" positive={savingRatio >= 0} icon={Target} tone="purple" sub="dari pemasukan" />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><h2>Tren pengeluaran</h2><p>Dalam jutaan rupiah</p></div>
            <span className="subtle-chip">{period}</span>
          </div>
          <ResponsiveContainer width="100%" height={270}>
            <AreaChart data={trend}>
              <CartesianGrid stroke="#EEF1F5" vertical={false} />
              <XAxis dataKey="m" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: any) => `Rp ${v} juta`} />
              <Area dataKey="v" name="Pengeluaran" stroke="#7A1F2B" fill="#7A1F2B" fillOpacity={0.1} strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div><h2>Distribusi kategori</h2><p>Pengeluaran berdasarkan kategori</p></div>
          </div>
          <ResponsiveContainer width="100%" height={270}>
            <PieChart>
              <Pie data={breakdown.length ? breakdown : [{ name: "Belum ada", value: 1, color: "#eef1f4" }]} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>
                {(breakdown.length ? breakdown : [{ name: "Belum ada", value: 1, color: "#eef1f4" }]).map((c, i) => <Cell key={i} fill={c.color} />)}
              </Pie>
              <Tooltip formatter={(v: any) => money(Number(v))} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><h2>Transaksi paling sering</h2><p>Frekuensi pengeluaran</p></div>
          </div>
          <ResponsiveContainer width="100%" height={245}>
            <BarChart data={items.length ? items : [{ name: "-", count: 0 }]} layout="vertical" margin={{ left: 8, right: 12 }}>
              <CartesianGrid stroke="#EEF1F5" horizontal={false} />
              <XAxis type="number" axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={85} />
              <Tooltip />
              <Bar dataKey="count" name="Jumlah" fill="#5B8DEF" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="panel insight-panel">
          <div className="insight-heading"><Sparkles size={18} /> Insight dari Fintrack AI</div>
          <div className="insight-item">
            <span className="insight-bullet green-bullet" />
            <div>
              <b>{top ? `Kategori terbesar: ${top.name}` : "Belum ada data pengeluaran"}</b>
              <p>{top ? `${Math.round((top.value / Math.max(expense, 1)) * 100)}% dari total pengeluaran bulan ini berasal dari ${top.name.toLowerCase()}.` : "Mulai catat transaksi agar analisis otomatis muncul di sini."}</p>
            </div>
          </div>
          <div className="insight-item">
            <span className="insight-bullet orange-bullet" />
            <div>
              <b>{savingRatio >= 20 ? "Arus kas sehat" : "Perhatikan pengeluaran"}</b>
              <p>Rasio menabung bulan ini {savingRatio}%. {savingRatio >= 20 ? "Pertahankan pola ini." : "Coba tekan pengeluaran tidak penting."}</p>
            </div>
          </div>
          <button className="btn btn-outline full">Diskusikan dengan AI <MessageCircle size={15} /></button>
        </section>
      </div>
    </div>
  );
}

function ReceiptsPage({
  receipts, onSaveReceipt,
}: {
  receipts: Receipt[];
  onSaveReceipt: (file: File, parsed: ParsedReceipt, ocrText: string) => Promise<boolean>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [ocrText, setOcrText] = useState("");
  const [parsed, setParsed] = useState<ParsedReceipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const choose = (f?: File) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setOcrText("");
    setParsed(null);
    setError("");
    setSaved(false);
  };

  const process = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    setProgress(0);
    try {
      const text = await recognizeImage(file, (p) => setProgress(p));
      setOcrText(text);
      if (!text.trim()) throw new Error("Tidak ada teks yang terbaca. Coba foto lebih terang dan fokus.");
      const response = await fetch("/api/ocr/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memproses nota.");
      setParsed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses nota.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!file || !parsed || busy) return;
    setBusy(true);
    setError("");
    const ok = await onSaveReceipt(file, parsed, ocrText);
    setBusy(false);
    if (ok) {
      setSaved(true);
      setParsed(null);
      setFile(null);
      setPreview("");
      setOcrText("");
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DOKUMEN TRANSAKSI</div>
          <h1>Bukti Nota</h1>
          <p>Foto nota dibaca OCR di perangkat, lalu dirapikan AI.</p>
        </div>
        <button className="btn btn-primary" onClick={() => input.current?.click()}><Upload size={16} /> Unggah nota</button>
        <input ref={input} type="file" hidden accept="image/*" onChange={(e) => choose(e.target.files?.[0])} />
      </div>

      <div className="receipt-grid">
        <div className="panel upload-panel">
          <div className="upload-drop" onClick={() => input.current?.click()}>
            {preview ? (
              <img src={preview} alt="Preview nota" style={{ maxHeight: 210, maxWidth: "100%", borderRadius: 10, objectFit: "contain" }} />
            ) : (
              <>
                <div className="upload-icon"><FileImage size={27} /></div>
                <h3>Unggah foto nota</h3>
                <p>Seret file ke sini atau klik untuk memilih gambar.</p>
                <span>PNG, JPG, WEBP · Maks. 10 MB</span>
                <button className="btn btn-outline"><Upload size={15} /> Pilih gambar</button>
              </>
            )}
          </div>

          {file && (
            <>
              <div className="receipt-preview">
                <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 0 }}>
                  <b style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{file.name}</b>
                  <small>{(file.size / 1024).toFixed(0)} KB · siap diproses OCR</small>
                </div>
                <button className="icon-btn" onClick={() => { setFile(null); setPreview(""); setParsed(null); setSaved(false); }}>
                  <Trash2 size={16} />
                </button>
              </div>

              {!parsed && (
                <button className="btn btn-primary full" style={{ marginTop: 10 }} onClick={process} disabled={busy}>
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <ScanLine size={15} />}
                  {busy ? ` Membaca nota… ${progress}%` : " Proses OCR + AI"}
                </button>
              )}

              {busy && (
                <div className="progress-track" style={{ marginTop: 10 }}>
                  <div style={{ width: `${progress}%`, background: "#7a1f2b" }} />
                </div>
              )}

              {error && <div className="empty-state" style={{ color: "#9b2c3b" }}>{error}</div>}

              {parsed && (
                <div className="draft-card" style={{ marginTop: 12, minWidth: 0 }}>
                  <div className="draft-title"><Sparkles size={15} /> Hasil ekstraksi <span>AI</span></div>
                  <div className="draft-line"><div><b>{parsed.merchant}</b><small>{parsed.category} · {formatDate(parsed.date)}</small></div><strong>{money(parsed.total)}</strong></div>
                  {parsed.items.slice(0, 6).map((item, i) => (
                    <div className="draft-line" key={i}><div><b>{item.name} ×{item.qty}</b></div><strong>{money(item.price)}</strong></div>
                  ))}
                  <div className="draft-total"><span>Keyakinan OCR</span><b>{Math.round(parsed.confidence * 100)}%</b></div>
                  <button className="btn btn-primary full" onClick={confirm} disabled={busy || parsed.total <= 0}>
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Simpan sebagai transaksi
                  </button>
                  <small className="draft-note">Gambar diunggah ke Supabase Storage (bucket privat).</small>
                </div>
              )}

              {saved && <div className="status-pill success" style={{ display: "inline-block", marginTop: 10 }}>Tersimpan ke database</div>}

              {ocrText && (
                <details style={{ marginTop: 10 }}>
                  <summary style={{ cursor: "pointer", fontSize: 10, color: "#7a1f2b", fontWeight: 700 }}>Lihat teks OCR mentah</summary>
                  <pre style={{ whiteSpace: "pre-wrap", fontSize: 10, color: "#718092", maxHeight: 160, overflow: "auto", background: "#f7f9fa", padding: 10, borderRadius: 8, marginTop: 8 }}>{ocrText}</pre>
                </details>
              )}
            </>
          )}
        </div>

        <div className="panel receipt-how">
          <h2>Bagaimana cara kerjanya?</h2>
          {[
            "Unggah foto nota belanja atau bukti pembayaran.",
            "Tesseract.js membaca teks langsung di perangkatmu.",
            "Gemini mengekstrak toko, tanggal, barang, dan total.",
            "Konfirmasi agar transaksi masuk ke laporan keuangan.",
          ].map((s, i) => (
            <div className="how-step" key={s}><span>{i + 1}</span><p>{s}</p></div>
          ))}
          <div className="notice">
            <Sparkles size={16} />
            <p>OCR berjalan di browser — gambar tidak dikirim ke Tesseract, hanya teks hasilnya yang diproses AI di server.</p>
          </div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div><h2>Riwayat nota</h2><p>Dokumen bukti transaksi tersimpan</p></div>
          <button className="btn btn-outline"><Filter size={14} /> Filter</button>
        </div>
        {receipts.map((r) => (
          <div className="receipt-history" key={r.id}>
            <div className="receipt-file-icon"><ReceiptText size={20} /></div>
            <div>
              <b>{r.merchant || r.file_name}</b>
              <small>{formatDate(r.created_at)} · {r.file_name}</small>
            </div>
            <span className="status-pill success">{r.status === "processed" ? "Tercatat" : r.status}</span>
            <b>{r.total !== null ? money(r.total) : "—"}</b>
          </div>
        ))}
        {receipts.length === 0 && <div className="empty-state">Belum ada nota yang diunggah.</div>}
      </section>
    </div>
  );
}

function WalletsPage({ wallets, transactions, onAdd }: {
  wallets: Wallet[]; transactions: Transaction[];
  onAdd: (w: Omit<Wallet, "id">) => Promise<boolean>;
}) {
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("Rekening bank");
  const [number, setNumber] = useState("");
  const [balance, setBalance] = useState("");
  const [tone, setTone] = useState("navy");
  const [saving, setSaving] = useState(false);

  const withBalance = wallets.map((w) => {
    const net = transactions
      .filter((t) => t.wallet === w.name && t.type !== "transfer")
      .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
    return { ...w, current: w.balance + net };
  });
  const total = withBalance.reduce((s, w) => s + w.current, 0);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const ok = await onAdd({
      name: name.trim(), type, account_number: number, balance: Number(balance) || 0, tone,
    });
    setSaving(false);
    if (ok) { setShow(false); setName(""); setNumber(""); setBalance(""); }
  };

  const iconFor = (tone: string) => (tone === "green" ? Banknote : tone === "purple" ? Target : CreditCard);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SUMBER DANA</div>
          <h1>Dompet & Rekening</h1>
          <p>Kelola saldo dari seluruh tempat penyimpanan uangmu.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShow(true)}><Plus size={16} /> Tambah dompet</button>
      </div>
      <div className="wallet-grid">
        {withBalance.map((w) => {
          const Icon = iconFor(w.tone);
          return (
            <div className="wallet-card" key={w.id}>
              <div className="wallet-card-top">
                <span className={`wallet-symbol ${w.tone}`}><Icon size={20} /></span>
                <button className="icon-btn"><MoreHorizontal size={18} /></button>
              </div>
              <span className="wallet-type">{w.type}</span>
              <h3>{w.name}</h3>
              <span className="wallet-number">{w.account_number || "—"}</span>
              <div className="wallet-balance-label">Saldo saat ini</div>
              <div className="wallet-balance">{money(w.current)}</div>
            </div>
          );
        })}
      </div>
      <div className="panel">
        <div className="panel-heading"><div><h2>Ringkasan saldo</h2><p>Distribusi saldo seluruh dompet</p></div></div>
        <div className="balance-summary">
          <div><span>Total aset likuid</span><b>{money(total)}</b></div>
          <div><span>Jumlah dompet aktif</span><b>{wallets.length} dompet</b></div>
          <div><span>Terakhir diperbarui</span><b>{formatDate(todayISO())}</b></div>
        </div>
      </div>

      {show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div><h2>Tambah dompet</h2><p>Simpan sumber dana baru untuk akunmu.</p></div>
              <button className="icon-btn" onClick={() => setShow(false)}><X size={19} /></button>
            </div>
            <label>Nama dompet<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Mandiri" /></label>
            <label>Tipe
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {["Rekening bank", "Uang cash", "E-wallet", "Tabungan", "Investasi"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Nomor / keterangan<input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="•••• 1234" /></label>
            <label>Saldo awal (Rp)<input type="number" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0" /></label>
            <label>Warna
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                {["navy", "green", "blue", "purple"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShow(false)}>Batal</button>
              <button className="btn btn-primary" onClick={submit} disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : "Simpan dompet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BudgetsPage({ budgets, transactions, onAdd }: {
  budgets: Budget[]; transactions: Transaction[];
  onAdd: (categoryId: string, limit: number) => Promise<boolean>;
}) {
  const [show, setShow] = useState(false);
  const [categoryId, setCategoryId] = useState(budgets[0]?.category_id ?? "");
  const [limit, setLimit] = useState("");
  const [saving, setSaving] = useState(false);
  const month = new Date().toISOString().slice(0, 7);

  const usedFor = (name: string) =>
    transactions
      .filter((t) => t.type === "expense" && t.category === name && monthKey(t.date) === month)
      .reduce((s, t) => s + t.amount, 0);

  const rows = budgets.map((b) => ({ ...b, used: usedFor(b.name) }));
  const totalLimit = rows.reduce((s, b) => s + b.limit, 0);
  const totalUsed = rows.reduce((s, b) => s + b.used, 0);

  const submit = async () => {
    if (!categoryId || !Number(limit)) return;
    setSaving(true);
    const ok = await onAdd(categoryId, Number(limit));
    setSaving(false);
    if (ok) { setShow(false); setLimit(""); }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">KONTROL PENGELUARAN</div>
          <h1>Anggaran</h1>
          <p>Atur batas pengeluaran dan pantau penggunaannya.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShow(true)}><Plus size={16} /> Buat anggaran</button>
      </div>
      <div className="budget-summary">
        <div><span>Total anggaran</span><b>{money(totalLimit)}</b></div>
        <div><span>Sudah digunakan</span><b>{money(totalUsed)}</b></div>
        <div><span>Sisa anggaran</span><b className="amount-income">{money(totalLimit - totalUsed)}</b></div>
      </div>
      <div className="budget-grid">
        {rows.map((b) => (
          <div className="panel budget-card" key={b.id}>
            <div className="budget-top">
              <div><h3>{b.name}</h3><small>Anggaran bulanan</small></div>
              <button className="icon-btn"><MoreHorizontal size={18} /></button>
            </div>
            <div className="budget-amount">{money(b.used)} <span>/ {money(b.limit)}</span></div>
            <div className="progress-track">
              <div style={{ width: `${Math.min((b.used / Math.max(b.limit, 1)) * 100, 100)}%`, background: b.color }} />
            </div>
            <div className="budget-foot">
              <span>{Math.round((b.used / Math.max(b.limit, 1)) * 100)}% terpakai</span>
              <b>{money(Math.max(b.limit - b.used, 0))} tersisa</b>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="empty-state">Belum ada anggaran untuk bulan ini.</div>}
      </div>

      {show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div><h2>Buat anggaran</h2><p>Tetapkan batas pengeluaran per kategori.</p></div>
              <button className="icon-btn" onClick={() => setShow(false)}><X size={19} /></button>
            </div>
            <label>Kategori
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {budgets.map((b) => <option key={b.category_id} value={b.category_id}>{b.name}</option>)}
              </select>
            </label>
            <label>Batas bulanan (Rp)<input type="number" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="1000000" /></label>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShow(false)}>Batal</button>
              <button className="btn btn-primary" onClick={submit} disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : "Simpan anggaran"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportsPage({ transactions }: { transactions: Transaction[] }) {
  const month = new Date().toISOString().slice(0, 7);
  const income = transactions.filter((t) => t.type === "income" && monthKey(t.date) === month).reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense" && monthKey(t.date) === month).reduce((s, t) => s + t.amount, 0);

  const exportCsv = () => {
    const rows = transactions.filter((t) => monthKey(t.date) === month);
    const csv = ["Tanggal,Judul,Kategori,Dompet,Tipe,Nominal", ...rows.map((t) => [t.date, `"${t.title}"`, t.category, t.wallet, t.type, t.amount].join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = `fintrack-laporan-${month}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">REKAP KEUANGAN</div>
          <h1>Laporan</h1>
          <p>Ringkasan keuangan untuk periode yang kamu pilih.</p>
        </div>
        <button className="btn btn-primary" onClick={exportCsv}><Download size={16} /> Ekspor laporan</button>
      </div>
      <div className="panel report-panel">
        <div className="report-icon"><FileBarChart size={27} /></div>
        <h2>Laporan keuangan {monthLabel(month)}</h2>
        <p>Ringkasan pemasukan, pengeluaran, dan arus kas bersih.</p>
        <div className="report-numbers">
          <div><span>Pemasukan</span><b className="amount-income">{money(income)}</b></div>
          <div><span>Pengeluaran</span><b className="amount-expense">{money(expense)}</b></div>
          <div><span>Arus kas bersih</span><b>{money(income - expense)}</b></div>
        </div>
        <button className="btn btn-outline" onClick={exportCsv}><Eye size={15} /> Unduh CSV</button>
      </div>
    </div>
  );
}

function SettingsPage({
  profile, onSave, onLogout,
}: {
  profile: Profile;
  onSave: (data: { full_name: string; currency: string; timezone: string }) => Promise<boolean>;
  onLogout: () => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [currency, setCurrency] = useState(profile.currency);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notif, setNotif] = useState(true);

  const save = async () => {
    setSaving(true);
    const ok = await onSave({ full_name: fullName, currency, timezone });
    setSaving(false);
    setSaved(ok);
    if (ok) setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PREFERENSI APLIKASI</div>
          <h1>Pengaturan</h1>
          <p>Atur profil dan pengalaman Fintrack AI.</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel settings-panel">
          <h2>Profil pengguna</h2>
          <div className="settings-profile">
            <div className="large-avatar">{initials(profile.full_name)}</div>
            <div><b>{profile.full_name}</b><p>{profile.email}</p></div>
          </div>
          <label>Nama lengkap<input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
          <label>Email<input value={profile.email} readOnly disabled /></label>
          <label>Mata uang
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="IDR">IDR — Rupiah Indonesia</option>
              <option value="USD">USD — US Dollar</option>
            </select>
          </label>
          <label>Zona waktu
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              <option value="Asia/Jakarta">Asia/Jakarta</option>
              <option value="Asia/Makassar">Asia/Makassar</option>
              <option value="Asia/Jayapura">Asia/Jayapura</option>
            </select>
          </label>
          <button className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : null}
            {saving ? " Menyimpan..." : saved ? " Tersimpan ✓" : "Simpan perubahan"}
          </button>
        </section>
        <section className="panel settings-panel">
          <h2>Preferensi</h2>
          <div className="setting-row">
            <div><b>Notifikasi anggaran</b><small>Peringatan saat anggaran hampir habis.</small></div>
            <button className={`toggle ${notif ? "on" : ""}`} onClick={() => setNotif(!notif)}><i /></button>
          </div>
          <div className="setting-row">
            <div><b>Konfirmasi transaksi AI</b><small>Periksa transaksi sebelum disimpan.</small></div>
            <span className="status-pill success">Aktif</span>
          </div>
          <div className="setting-row">
            <div><b>Bahasa aplikasi</b><small>Bahasa antarmuka.</small></div>
            <b>Indonesia</b>
          </div>
          <div className="setting-row">
            <div><b>Penyimpanan data</b><small>PostgreSQL via Supabase, terisolasi per akun.</small></div>
            <span className="status-pill success">Aman</span>
          </div>
          <button className="btn btn-outline full" style={{ marginTop: 18 }} onClick={onLogout}>
            <LogOut size={15} /> Keluar dari akun
          </button>
        </section>
      </div>
    </div>
  );
}

export default function FintrackApp({
  user, profile: initialProfile, initialTransactions, initialWallets,
  initialCategories, initialBudgets, initialReceipts, initialMessages,
}: {
  user: { id: string; email: string };
  profile: Profile;
  initialTransactions: Transaction[];
  initialWallets: Wallet[];
  initialCategories: Category[];
  initialBudgets: Budget[];
  initialReceipts: Receipt[];
  initialMessages: ChatMessage[];
}) {
  const router = useRouter();
  const [supabase] = useState(() => {
    try { return createClient(); } catch { return null; }
  });
  const [page, setPage] = useState<Page>("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [wallets, setWallets] = useState<Wallet[]>(initialWallets);
  const [categories] = useState<Category[]>(initialCategories);
  const [budgets, setBudgets] = useState<Budget[]>(initialBudgets);
  const [receipts, setReceipts] = useState<Receipt[]>(initialReceipts);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const categoryByName = useMemo(
    () => new Map(categories.map((c) => [c.name, c])),
    [categories],
  );
  const walletByName = useMemo(
    () => new Map(wallets.map((w) => [w.name, w])),
    [wallets],
  );

  const notify = (type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const mapRow = (row: any): Transaction => ({
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    method: row.method,
    source: row.source,
    date: String(row.occurred_at),
    category: row.categories?.name ?? "Lainnya",
    wallet: row.wallets?.name ?? "Tunai",
  });

  const persistTransactions = async (items: Transaction[], receiptId?: string) => {
    if (!supabase) { notify("err", "Supabase belum dikonfigurasi."); return false; }
    if (!items.length) return false;
    const rows = items.map((t) => ({
      user_id: user.id,
      title: t.title,
      amount: t.amount,
      type: t.type,
      method: t.method,
      source: t.source,
      occurred_at: t.date,
      category_id: categoryByName.get(t.category)?.id ?? null,
      wallet_id: walletByName.get(t.wallet)?.id ?? null,
      receipt_id: receiptId ?? null,
    }));
    const { data, error } = await supabase
      .from("transactions")
      .insert(rows)
      .select("id,title,amount,type,method,source,occurred_at,categories(name),wallets(name)");
    if (error) { notify("err", `Gagal menyimpan: ${error.message}`); return false; }
    setTransactions((old) => [...(data ?? []).map(mapRow), ...old]);
    return true;
  };

  const saveDrafts = async (drafts: Transaction[], messageId?: string) => {
    const ok = await persistTransactions(drafts);
    if (ok) {
      notify("ok", `${drafts.length} transaksi tersimpan.`);
      if (supabase && messageId && !messageId.startsWith("greeting")) {
        await supabase.from("chat_messages").update({ drafts: null }).eq("id", messageId);
      }
    }
    return ok;
  };

  const addTransaction = (t: Transaction) => persistTransactions([t]);

  const addWallet = async (wallet: Omit<Wallet, "id">) => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from("wallets")
      .insert({ user_id: user.id, ...wallet })
      .select("id,name,type,account_number,balance,tone")
      .single();
    if (error) { notify("err", `Gagal menambah dompet: ${error.message}`); return false; }
    setWallets((old) => [...old, { ...data, balance: Number(data.balance) }]);
    notify("ok", "Dompet ditambahkan.");
    return true;
  };

  const addBudget = async (categoryId: string, limit: number) => {
    if (!supabase) return false;
    const period = new Date().toISOString().slice(0, 7);
    const category = categories.find((c) => c.id === categoryId);
    if (!category) return false;
    const { data, error } = await supabase
      .from("budgets")
      .upsert(
        { user_id: user.id, category_id: categoryId, period, limit_amount: limit },
        { onConflict: "user_id,category_id,period" },
      )
      .select("id,category_id,period,limit_amount")
      .single();
    if (error) { notify("err", `Gagal menyimpan anggaran: ${error.message}`); return false; }
    setBudgets((old) => {
      const others = old.filter((b) => b.category_id !== categoryId);
      return [...others, {
        id: data.id, category_id: categoryId, name: category.name,
        limit: Number(data.limit_amount), used: 0, color: category.color,
      }];
    });
    notify("ok", "Anggaran disimpan.");
    return true;
  };

  const saveReceipt = async (file: File, parsed: ParsedReceipt, ocrText: string) => {
    if (!supabase) return false;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${user.id}/${uid()}-${safeName}`;
    const upload = await supabase.storage.from("receipts").upload(path, file, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });
    if (upload.error) {
      notify("err", `Gagal mengunggah nota: ${upload.error.message}`);
      return false;
    }

    const { data: receipt, error: receiptError } = await supabase
      .from("receipts")
      .insert({
        user_id: user.id,
        storage_path: path,
        file_name: file.name,
        mime_type: file.type,
        ocr_text: ocrText,
        merchant: parsed.merchant,
        total: parsed.total,
        status: "processed",
        occurred_at: parsed.date,
      })
      .select("id,file_name,merchant,total,status,created_at")
      .single();
    if (receiptError) { notify("err", `Gagal menyimpan nota: ${receiptError.message}`); return false; }

    const ok = await persistTransactions([{
      id: uid(),
      title: parsed.merchant,
      category: parsed.category,
      date: parsed.date,
      amount: parsed.total,
      type: "expense",
      wallet: wallets[0]?.name ?? "Tunai",
      method: "Nota",
      source: "Nota",
    }], receipt.id);

    if (ok) {
      setReceipts((old) => [{
        id: receipt.id, file_name: receipt.file_name, merchant: receipt.merchant,
        total: receipt.total === null ? null : Number(receipt.total),
        status: receipt.status, created_at: receipt.created_at,
      }, ...old]);
      notify("ok", "Nota dan transaksi tersimpan.");
    }
    return ok;
  };

  const updateProfile = async (data: { full_name: string; currency: string; timezone: string }) => {
    if (!supabase) return false;
    const { error } = await supabase.from("profiles").update(data).eq("id", user.id);
    if (error) { notify("err", `Gagal menyimpan profil: ${error.message}`); return false; }
    setProfile((old) => ({ ...old, ...data }));
    notify("ok", "Profil diperbarui.");
    return true;
  };

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const content = useMemo(() => {
    switch (page) {
      case "Dashboard":
        return <Dashboard transactions={transactions} wallets={wallets} categories={categories} profile={profile} setPage={setPage} />;
      case "AI Assistant":
        return <ChatPage profile={profile} initialMessages={initialMessages} onSaveDrafts={saveDrafts} />;
      case "Transaksi":
        return <TransactionsPage transactions={transactions} categories={categories} wallets={wallets} onAdd={addTransaction} />;
      case "Analitik":
        return <AnalyticsPage transactions={transactions} categories={categories} />;
      case "Bukti Nota":
        return <ReceiptsPage receipts={receipts} onSaveReceipt={saveReceipt} />;
      case "Dompet & Rekening":
        return <WalletsPage wallets={wallets} transactions={transactions} onAdd={addWallet} />;
      case "Anggaran":
        return <BudgetsPage budgets={budgets} transactions={transactions} onAdd={addBudget} />;
      case "Laporan":
        return <ReportsPage transactions={transactions} />;
      case "Pengaturan":
        return <SettingsPage profile={profile} onSave={updateProfile} onLogout={logout} />;
    }
  }, [page, transactions, wallets, categories, budgets, receipts, profile, initialMessages]);

  return (
    <div className="app-shell">
      <Sidebar
        page={page} setPage={setPage} profile={profile}
        mobileOpen={mobileOpen} closeMobile={() => setMobileOpen(false)}
        onLogout={logout}
      />
      <main className="main-area">
        <Header page={page} onMenu={() => setMobileOpen(true)} profile={profile} />
        {notice && (
          <div style={{
            position: "fixed", right: 18, bottom: 18, zIndex: 100,
            background: notice.type === "ok" ? "#237a65" : "#9b2c3b",
            color: "#fff", padding: "11px 15px", borderRadius: 10, fontSize: 12,
            boxShadow: "0 10px 30px rgba(20,45,78,.2)", maxWidth: 360,
          }}>
            {notice.text}
          </div>
        )}
        {content}
        <footer className="app-footer">
          <span>© 2026 FINTRACK AI</span>
          <span>Personal Finance, made simpler with AI.</span>
          <span className="demo-tag"><i /> LIVE · POSTGRESQL</span>
        </footer>
      </main>
    </div>
  );
}
