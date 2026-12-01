"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Download,
  Filter,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { useDashboard } from "./context";
import {
  EmptyState,
  StatCard,
  TransactionTable,
  money,
} from "./common";
import {
  currentPeriod,
  filterMonth,
  filterRange,
  formatPercent,
  monthLabel,
  percentChange,
  previousPeriodRange,
  totals,
} from "@/lib/dashboard";
import { transactionsToCsv, downloadCsv } from "@/lib/csv";
import { todayISO } from "@/lib/format";
import type { TransactionInput } from "@/lib/types";

const METHODS = ["Tunai", "Transfer", "Debit", "QRIS", "Kartu Kredit", "Lainnya"];

export default function TransactionsPage({ externalQuery = "" }: { externalQuery?: string }) {
  const {
    transactions,
    categories,
    wallets,
    busy,
    addTransaction,
    deleteTransaction,
  } = useDashboard();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"Semua" | "Pemasukan" | "Pengeluaran">("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "expense" as "income" | "expense",
    category: categories[0]?.name ?? "Lainnya",
    wallet: wallets[0]?.name ?? "Tunai",
    method: "Tunai",
    date: todayISO(),
  });

  useEffect(() => {
    if (externalQuery) setQuery(externalQuery);
  }, [externalQuery]);

  const month = currentPeriod();
  const monthTotals = useMemo(() => totals(filterMonth(transactions, month)), [month, transactions]);
  const previousTotals = useMemo(
    () => totals(filterRange(transactions, previousPeriodRange("Bulanan"))),
    [transactions],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter !== "Semua" && tx.type !== (filter === "Pemasukan" ? "income" : "expense")) {
        return false;
      }
      if (categoryFilter !== "Semua" && tx.category !== categoryFilter) return false;
      if (!needle) return true;
      return `${tx.title} ${tx.category} ${tx.wallet} ${tx.method} ${tx.source}`
        .toLowerCase()
        .includes(needle);
    });
  }, [categoryFilter, filter, query, transactions]);

  const openForm = () => {
    setForm({
      title: "",
      amount: "",
      type: "expense",
      category: categories[0]?.name ?? "Lainnya",
      wallet: wallets[0]?.name ?? "Tunai",
      method: "Tunai",
      date: todayISO(),
    });
    setShowForm(true);
  };

  const submit = async () => {
    const amount = Number(form.amount);
    if (!form.title.trim()) return;
    if (!Number.isFinite(amount) || amount <= 0) return;

    const input: TransactionInput = {
      title: form.title.trim(),
      amount: Math.round(amount),
      type: form.type,
      category: form.category,
      wallet: form.wallet,
      method: form.method,
      date: form.date,
    };

    setSaving(true);
    const saved = await addTransaction(input, "Manual");
    setSaving(false);
    if (saved) setShowForm(false);
  };

  const remove = async (id: string) => {
    const target = transactions.find((tx) => tx.id === id);
    if (!target) return;
    if (
      !window.confirm(
        `Hapus transaksi "${target.title}" sebesar ${money(target.amount)}?`,
      )
    ) {
      return;
    }
    await deleteTransaction(id);
  };

  const exportCsv = () => {
    downloadCsv(
      `fintrack-transaksi-${todayISO()}.csv`,
      transactionsToCsv(filtered),
    );
  };

  const incomeChange = percentChange(monthTotals.income, previousTotals.income);
  const expenseChange = percentChange(monthTotals.expense, previousTotals.expense);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MANAJEMEN KEUANGAN</div>
          <h1>Transaksi</h1>
          <p>
            Kelola seluruh pemasukan dan pengeluaranmu. {monthLabel(month)} tersimpan
            otomatis di PostgreSQL.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openForm}>
          <Plus size={16} /> Tambah transaksi
        </button>
      </div>

      <div className="stat-grid compact-stats">
        <StatCard
          title="Pemasukan"
          value={money(monthTotals.income)}
          change={formatPercent(incomeChange)}
          positive={incomeChange >= 0}
          icon={TrendingUp}
          tone="green"
          sub="bulan ini"
        />
        <StatCard
          title="Pengeluaran"
          value={money(monthTotals.expense)}
          change={formatPercent(expenseChange)}
          positive={expenseChange <= 0}
          icon={TrendingDown}
          tone="orange"
          sub="bulan ini"
        />
        <StatCard
          title="Transaksi"
          value={`${transactions.length} catatan`}
          change={`${monthTotals.count} bulan ini`}
          positive
          icon={ArrowLeftRight}
          tone="blue"
          sub="seluruh riwayat"
        />
      </div>

      <section className="panel">
        <div className="transaction-toolbar">
          <div className="filter-tabs">
            {(["Semua", "Pemasukan", "Pengeluaran"] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={filter === item ? "selected" : ""}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="toolbar-right">
            <div className="search-box">
              <Search size={15} />
              <input
                placeholder="Cari transaksi..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <label className="filter-select" title="Filter kategori">
              <Filter size={14} />
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="Semua">Semua kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-outline" onClick={exportCsv}>
              <Download size={15} /> Ekspor
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Tidak ada transaksi yang cocok"
            description="Ubah kata kunci, filter, atau tambahkan transaksi baru."
            action={
              <button type="button" className="btn btn-primary" onClick={openForm}>
                <Plus size={15} /> Tambah transaksi
              </button>
            }
          />
        ) : (
          <TransactionTable transactions={filtered} onDelete={remove} />
        )}
      </section>

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>Tambah transaksi</h2>
                <p>Catat pemasukan atau pengeluaran secara manual.</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowForm(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="form-tabs">
              <button
                type="button"
                className={form.type === "expense" ? "active expense-tab" : ""}
                onClick={() => setForm((current) => ({ ...current, type: "expense" }))}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                className={form.type === "income" ? "active income-tab" : ""}
                onClick={() => setForm((current) => ({ ...current, type: "income" }))}
              >
                Pemasukan
              </button>
            </div>

            <label>
              Nama transaksi
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Contoh: Makan siang"
              />
            </label>
            <label>
              Nominal (Rp)
              <input
                type="number"
                min="1"
                value={form.amount}
                onChange={(event) =>
                  setForm((current) => ({ ...current, amount: event.target.value }))
                }
                placeholder="50000"
              />
            </label>
            <label>
              Kategori
              <select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({ ...current, category: event.target.value }))
                }
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dompet
              <select
                value={form.wallet}
                onChange={(event) =>
                  setForm((current) => ({ ...current, wallet: event.target.value }))
                }
              >
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.name}>
                    {wallet.name} — {money(wallet.balance)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Metode
              <select
                value={form.method}
                onChange={(event) =>
                  setForm((current) => ({ ...current, method: event.target.value }))
                }
              >
                {METHODS.map((method) => (
                  <option key={method}>{method}</option>
                ))}
              </select>
            </label>
            <label>
              Tanggal
              <input
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm((current) => ({ ...current, date: event.target.value }))
                }
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowForm(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void submit()}
                disabled={saving || busy?.key === "transactions"}
              >
                Simpan transaksi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
