"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  MessageCircle,
  Wallet,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Eye,
  MoreHorizontal,
  Sparkles,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboard } from "./context";
import {
  EmptyState,
  PeriodTabs,
  StatCard,
  TransactionTable,
  money,
} from "./common";
import {
  categoryBreakdown,
  currentPeriod,
  dailySeries,
  filterMonth,
  filterRange,
  formatPercent,
  monthLabel,
  monthlySeries,
  percentChange,
  previousPeriodRange,
  totals,
} from "@/lib/dashboard";
import { formatDate, todayISO } from "@/lib/format";

export default function DashboardHome({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const { transactions, wallets, categories, profile } = useDashboard();
  const [period, setPeriod] = useState("Bulanan");

  const month = currentPeriod();
  const monthTransactions = useMemo(
    () => filterMonth(transactions, month),
    [month, transactions],
  );
  const monthTotals = useMemo(() => totals(monthTransactions), [monthTransactions]);
  const previousTotals = useMemo(
    () => totals(filterRange(transactions, previousPeriodRange("Bulanan"))),
    [transactions],
  );

  const totalBalance = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  const breakdown = useMemo(
    () => categoryBreakdown(monthTransactions, categories),
    [categories, monthTransactions],
  );

  const chartData = useMemo(() => {
    if (period === "Tahunan") {
      return { data: monthlySeries(transactions, 12), key: "m" };
    }
    if (period === "Bulanan") {
      return { data: monthlySeries(transactions, 6), key: "m" };
    }
    return { data: dailySeries(transactions, 7), key: "day" };
  }, [period, transactions]);

  const incomeChange = percentChange(monthTotals.income, previousTotals.income);
  const expenseChange = percentChange(monthTotals.expense, previousTotals.expense);
  const netChange = percentChange(monthTotals.net, previousTotals.net);
  const countChange = percentChange(monthTotals.count, previousTotals.count);
  const firstName = profile.full_name.split(" ")[0] || "Pengguna";

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SELAMAT DATANG KEMBALI</div>
          <h1>Dashboard</h1>
          <p>
            Halo {firstName}, pantau kondisi keuanganmu untuk {monthLabel(month)}.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate("AI Assistant")}
        >
          <MessageCircle size={16} /> Catat dengan AI
        </button>
      </div>

      <div className="balance-card">
        <div className="balance-orb orb-one" />
        <div className="balance-orb orb-two" />
        <div className="balance-top">
          <div>
            <span className="balance-label">TOTAL SALDO</span>
            <div className="balance-number">{money(totalBalance)}</div>
          </div>
          <button type="button" className="balance-eye" title="Saldo dari semua dompet">
            <Eye size={17} />
          </button>
        </div>
        <div className="balance-bottom">
          <div>
            <span>
              <ArrowUpRight size={14} /> Pemasukan bulan ini
            </span>
            <b>{money(monthTotals.income)}</b>
          </div>
          <div>
            <span>
              <TrendingDown size={14} /> Pengeluaran bulan ini
            </span>
            <b>{money(monthTotals.expense)}</b>
          </div>
          <div className="balance-period">Per {formatDate(todayISO())}</div>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          title="Pemasukan bulan ini"
          value={money(monthTotals.income)}
          change={formatPercent(incomeChange)}
          positive={incomeChange >= 0}
          icon={TrendingUp}
          tone="green"
          sub="vs bulan lalu"
        />
        <StatCard
          title="Pengeluaran bulan ini"
          value={money(monthTotals.expense)}
          change={formatPercent(expenseChange)}
          positive={expenseChange <= 0}
          icon={TrendingDown}
          tone="orange"
          sub="vs bulan lalu"
        />
        <StatCard
          title="Arus kas bersih"
          value={money(monthTotals.net)}
          change={formatPercent(netChange)}
          positive={netChange >= 0}
          icon={Wallet}
          tone="blue"
          sub="pemasukan − pengeluaran"
        />
        <StatCard
          title="Total transaksi"
          value={`${monthTotals.count} transaksi`}
          change={formatPercent(countChange)}
          positive={countChange >= 0}
          icon={ArrowLeftRight}
          tone="purple"
          sub="vs bulan lalu"
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel cashflow-panel">
          <div className="panel-heading">
            <div>
              <h2>Arus kas</h2>
              <p>Perbandingan uang masuk dan keluar</p>
            </div>
            <PeriodTabs period={period} setPeriod={setPeriod} />
          </div>
          <div className="chart-legend">
            <span>
              <i className="dot income-dot" /> Pemasukan
            </span>
            <span>
              <i className="dot expense-dot" /> Pengeluaran
            </span>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={255}>
              <AreaChart
                data={chartData.data}
                margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
              >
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
                <XAxis
                  dataKey={chartData.key}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#8995A5", fontSize: 11 }}
                  dy={9}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#8995A5", fontSize: 10 }}
                  tickFormatter={(value) => `${(Number(value) / 1000000).toFixed(1)}jt`}
                />
                <Tooltip
                  formatter={(value) => money(Number(value))}
                  contentStyle={{
                    border: "1px solid #E9EDF2",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Pemasukan"
                  stroke="#237A65"
                  strokeWidth={2.5}
                  fill="url(#incomeFill)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Pengeluaran"
                  stroke="#E58A72"
                  strokeWidth={2.5}
                  fill="url(#expenseFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel category-panel">
          <div className="panel-heading">
            <div>
              <h2>Pengeluaran per kategori</h2>
              <p>Distribusi pengeluaran {monthLabel(month)}</p>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onNavigate("Analitik")}
            >
              <MoreHorizontal size={19} />
            </button>
          </div>
          {breakdown.length === 0 ? (
            <EmptyState
              title="Belum ada pengeluaran"
              description="Transaksi pengeluaran bulan ini akan tampil di sini."
            />
          ) : (
            <>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={57}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {breakdown.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => money(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <b>{money(monthTotals.expense)}</b>
                  <span>Total keluar</span>
                </div>
              </div>
              <div className="category-legend">
                {breakdown.slice(0, 5).map((slice) => (
                  <div key={slice.name}>
                    <span>
                      <i className="dot" style={{ background: slice.color }} />
                      {slice.name}
                    </span>
                    <b>
                      {monthTotals.expense > 0
                        ? Math.round((slice.value / monthTotals.expense) * 100)
                        : 0}
                      %
                    </b>
                  </div>
                ))}
              </div>
            </>
          )}
          <button
            type="button"
            className="text-link"
            onClick={() => onNavigate("Analitik")}
          >
            Lihat analitik lengkap <ArrowUpRight size={14} />
          </button>
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>Transaksi terbaru</h2>
            <p>Aktivitas keuangan terakhir yang tersimpan</p>
          </div>
          <button
            type="button"
            className="text-link"
            onClick={() => onNavigate("Transaksi")}
          >
            Lihat semua <ArrowUpRight size={14} />
          </button>
        </div>
        {transactions.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi"
            description="Mulai dengan mencatat lewat chat AI, mengunggah nota, atau menambah transaksi manual."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate("AI Assistant")}
              >
                <Sparkles size={15} /> Catat dengan AI
              </button>
            }
          />
        ) : (
          <TransactionTable transactions={transactions.slice(0, 5)} />
        )}
      </section>
    </div>
  );
}
