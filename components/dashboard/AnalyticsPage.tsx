"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Download,
  MessageCircle,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboard } from "./context";
import { EmptyState, PeriodTabs, StatCard, money } from "./common";
import {
  categoryBreakdown,
  dailySeries,
  filterPeriod,
  filterRange,
  formatPercent,
  monthLabel,
  monthlySeries,
  percentChange,
  periodRange,
  previousPeriodRange,
  topTitles,
  totals,
  type AnalyticsPeriod,
} from "@/lib/dashboard";
import { downloadCsv, transactionsToCsv } from "@/lib/csv";
import { todayISO } from "@/lib/format";

const TABS = ["Ringkasan", "Arus kas", "Kategori", "Barang", "Perbandingan"] as const;
type Tab = (typeof TABS)[number];

export default function AnalyticsPage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const { transactions, categories } = useDashboard();
  const [period, setPeriod] = useState<AnalyticsPeriod>("Bulanan");
  const [tab, setTab] = useState<Tab>("Ringkasan");

  const filtered = useMemo(() => filterPeriod(transactions, period), [period, transactions]);
  const current = useMemo(() => totals(filtered), [filtered]);
  const previous = useMemo(
    () => totals(filterRange(transactions, previousPeriodRange(period))),
    [period, transactions],
  );
  const breakdown = useMemo(
    () => categoryBreakdown(filtered, categories),
    [categories, filtered],
  );
  const trend = useMemo(() => monthlySeries(transactions, 6), [transactions]);
  const daily = useMemo(() => dailySeries(transactions, 7), [transactions]);
  const top = useMemo(() => topTitles(filtered, 5), [filtered]);

  const range = periodRange(period);
  const days = Math.max(
    1,
    Math.round(
      (Date.parse(range.end) - Date.parse(range.start)) / 86400000,
    ) + 1,
  );
  const averageDaily = current.expense / days;
  const savingsRatio = current.income > 0 ? (current.net / current.income) * 100 : 0;
  const topCategory = breakdown[0];
  const largestExpense = filtered
    .filter((tx) => tx.type === "expense")
    .sort((a, b) => b.amount - a.amount)[0];

  const incomeChange = percentChange(current.income, previous.income);
  const expenseChange = percentChange(current.expense, previous.expense);
  const averageChange = percentChange(
    averageDaily,
    previous.expense /
      Math.max(
        1,
        Math.round(
          (Date.parse(previousPeriodRange(period).end) -
            Date.parse(previousPeriodRange(period).start)) /
            86400000,
        ) + 1,
      ),
  );
  const savingsPrevious =
    previous.income > 0 ? (previous.net / previous.income) * 100 : 0;

  const exportCsv = () => {
    downloadCsv(
      `fintrack-analitik-${period.toLowerCase()}-${todayISO()}.csv`,
      transactionsToCsv(filtered),
    );
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">INSIGHT KEUANGAN</div>
          <h1>Analitik</h1>
          <p>Pahami pola pemasukan dan pengeluaranmu dari data yang tersimpan.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={exportCsv}>
          <Download size={16} /> Unduh laporan
        </button>
      </div>

      <div className="analytics-controls">
        <PeriodTabs period={period} setPeriod={(value) => setPeriod(value as AnalyticsPeriod)} />
        <span className="subtle-chip">
          <CalendarDays size={13} /> {range.start} — {range.end}
        </span>
      </div>

      <div className="analytics-tabs">
        {TABS.map((item) => (
          <button
            type="button"
            className={tab === item ? "active" : ""}
            key={item}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="stat-grid">
        <StatCard
          title="Total pemasukan"
          value={money(current.income)}
          change={formatPercent(incomeChange)}
          positive={incomeChange >= 0}
          icon={TrendingUp}
          tone="green"
          sub="vs periode lalu"
        />
        <StatCard
          title="Total pengeluaran"
          value={money(current.expense)}
          change={formatPercent(expenseChange)}
          positive={expenseChange <= 0}
          icon={TrendingDown}
          tone="orange"
          sub="vs periode lalu"
        />
        <StatCard
          title="Rata-rata harian"
          value={money(averageDaily)}
          change={formatPercent(averageChange)}
          positive={averageChange <= 0}
          icon={CalendarDays}
          tone="blue"
          sub="pengeluaran per hari"
        />
        <StatCard
          title="Rasio menabung"
          value={`${Math.round(savingsRatio)}%`}
          change={formatPercent(savingsRatio - savingsPrevious)}
          positive={savingsRatio >= 0}
          icon={Target}
          tone="purple"
          sub="dari pemasukan"
        />
      </div>

      {filtered.length === 0 ? (
        <section className="panel">
          <EmptyState
            title="Belum ada data pada periode ini"
            description="Transaksi yang kamu catat akan langsung muncul di analitik."
          />
        </section>
      ) : (
        <>
          {(tab === "Ringkasan" || tab === "Arus kas") && (
            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>{tab === "Arus kas" ? "Arus kas 7 hari" : "Tren 6 bulan"}</h2>
                    <p>
                      {tab === "Arus kas"
                        ? "Pemasukan dan pengeluaran harian"
                        : "Perbandingan pemasukan dan pengeluaran bulanan"}
                    </p>
                  </div>
                  <span className="subtle-chip">{period}</span>
                </div>
                <ResponsiveContainer width="100%" height={270}>
                  <AreaChart
                    data={tab === "Arus kas" ? daily : trend}
                    margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="analyticsIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#237A65" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#237A65" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="analyticsExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7A1F2B" stopOpacity={0.16} />
                        <stop offset="100%" stopColor="#7A1F2B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#EEF1F5" vertical={false} />
                    <XAxis
                      dataKey={tab === "Arus kas" ? "day" : "m"}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#8995A5", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#8995A5", fontSize: 10 }}
                      tickFormatter={(value) => `${(Number(value) / 1000000).toFixed(1)}jt`}
                    />
                    <Tooltip formatter={(value) => money(Number(value))} />
                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Pemasukan"
                      stroke="#237A65"
                      fill="url(#analyticsIncome)"
                      strokeWidth={2.5}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="expense"
                      name="Pengeluaran"
                      stroke="#7A1F2B"
                      fill="url(#analyticsExpense)"
                      strokeWidth={2.5}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Distribusi kategori</h2>
                    <p>Pengeluaran berdasarkan kategori</p>
                  </div>
                </div>
                {breakdown.length === 0 ? (
                  <EmptyState
                    title="Belum ada pengeluaran"
                    description="Distribusi muncul setelah ada transaksi pengeluaran."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height={270}>
                    <PieChart>
                      <Pie
                        data={breakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={3}
                        isAnimationActive={false}
                      >
                        {breakdown.map((slice) => (
                          <Cell key={slice.name} fill={slice.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => money(Number(value))} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </section>
            </div>
          )}

          {tab === "Arus kas" && (
            <section className="panel" style={{ marginTop: 16 }}>
              <div className="panel-heading">
                <div>
                  <h2>Pemasukan vs pengeluaran bulanan</h2>
                  <p>Enam bulan terakhir</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#EEF1F5" vertical={false} />
                  <XAxis
                    dataKey="m"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8995A5", fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8995A5", fontSize: 10 }}
                    tickFormatter={(value) => `${(Number(value) / 1000000).toFixed(1)}jt`}
                  />
                  <Tooltip formatter={(value) => money(Number(value))} />
                  <Bar dataKey="income" name="Pemasukan" fill="#237A65" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="expense" name="Pengeluaran" fill="#7A1F2B" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          )}

          {tab === "Kategori" && (
            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Distribusi kategori</h2>
                    <p>{monthLabel(todayISO().slice(0, 7))} · {period}</p>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={96}
                      paddingAngle={3}
                      isAnimationActive={false}
                    >
                      {breakdown.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => money(Number(value))} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Rincian kategori</h2>
                    <p>Diurutkan dari pengeluaran terbesar</p>
                  </div>
                </div>
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Kategori</th>
                      <th>Transaksi</th>
                      <th>Total</th>
                      <th>Porsi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.map((slice) => (
                      <tr key={slice.name}>
                        <td>
                          <span className="category-dot" style={{ background: slice.color }} />
                          {slice.name}
                        </td>
                        <td>{slice.count}x</td>
                        <td>{money(slice.value)}</td>
                        <td>
                          {current.expense > 0
                            ? Math.round((slice.value / current.expense) * 100)
                            : 0}
                          %
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {tab === "Barang" && (
            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Transaksi paling sering</h2>
                    <p>Berdasarkan judul transaksi pengeluaran</p>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={245}>
                  <BarChart data={top} layout="vertical" margin={{ left: 8, right: 12 }}>
                    <CartesianGrid stroke="#EEF1F5" horizontal={false} />
                    <XAxis type="number" axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      axisLine={false}
                      tickLine={false}
                      width={130}
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Jumlah pembelian"
                      fill="#5B8DEF"
                      radius={[0, 6, 6, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Nilai per transaksi</h2>
                    <p>Total pengeluaran dari judul yang sama</p>
                  </div>
                </div>
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Transaksi</th>
                      <th>Frekuensi</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top.map((item) => (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td>{item.count}x</td>
                        <td>{money(item.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {tab === "Perbandingan" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Perbandingan bulanan</h2>
                  <p>Enam bulan terakhir</p>
                </div>
              </div>
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>Bulan</th>
                    <th>Pemasukan</th>
                    <th>Pengeluaran</th>
                    <th>Arus kas bersih</th>
                  </tr>
                </thead>
                <tbody>
                  {trend.map((month) => (
                    <tr key={month.key}>
                      <td>{monthLabel(month.key)}</td>
                      <td className="amount-income">{money(month.income)}</td>
                      <td className="amount-expense">{money(month.expense)}</td>
                      <td>{money(month.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {tab === "Ringkasan" && (
            <section className="panel insight-panel" style={{ marginTop: 16 }}>
              <div className="insight-heading">
                <Sparkles size={18} /> Insight dari datamu
              </div>
              <div className="insight-item">
                <span className="insight-bullet green-bullet" />
                <div>
                  <b>
                    {topCategory
                      ? `Kategori terbesar: ${topCategory.name}`
                      : "Belum ada kategori pengeluaran"}
                  </b>
                  <p>
                    {topCategory
                      ? `${Math.round((topCategory.value / Math.max(1, current.expense)) * 100)}% dari total pengeluaran periode ini berasal dari ${topCategory.name}.`
                      : "Catat pengeluaran pertamamu untuk melihat kategori terbesar."}
                  </p>
                </div>
              </div>
              <div className="insight-item">
                <span className="insight-bullet orange-bullet" />
                <div>
                  <b>
                    {largestExpense
                      ? `Pengeluaran terbesar: ${largestExpense.title}`
                      : "Rasio menabung"}
                  </b>
                  <p>
                    {largestExpense
                      ? `${money(largestExpense.amount)} pada ${largestExpense.date} lewat ${largestExpense.wallet}.`
                      : `Arus kas bersih periode ini ${money(current.net)}.`}
                  </p>
                </div>
              </div>
              <div className="insight-item">
                <span className="insight-bullet green-bullet" />
                <div>
                  <b>Rasio menabung {Math.round(savingsRatio)}%</b>
                  <p>
                    {savingsRatio >= 20
                      ? "Kondisi sehat. Pertahankan porsi tabungan minimal 20% dari pemasukan."
                      : "Pemasukan yang tersisa setelah pengeluaran masih di bawah 20%. Pertimbangkan menekan kategori terbesar."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline full"
                onClick={() => onNavigate("AI Assistant")}
              >
                Diskusikan dengan AI <MessageCircle size={15} />
              </button>
            </section>
          )}
        </>
      )}
    </div>
  );
}
