"use client";

import { useMemo, useState } from "react";
import { Download, FileBarChart, Printer } from "lucide-react";
import { useDashboard } from "./context";
import { money } from "./common";
import {
  categoryBreakdown,
  currentPeriod,
  filterMonth,
  monthLabel,
  totals,
} from "@/lib/dashboard";
import { downloadCsv, transactionsToCsv } from "@/lib/csv";

export default function ReportsPage() {
  const { transactions, categories } = useDashboard();
  const [month, setMonth] = useState(currentPeriod());

  const filtered = useMemo(
    () => filterMonth(transactions, month),
    [month, transactions],
  );
  const summary = useMemo(() => totals(filtered), [filtered]);
  const breakdown = useMemo(
    () => categoryBreakdown(filtered, categories),
    [categories, filtered],
  );
  const biggest = [...filtered]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  const exportCsv = () => {
    downloadCsv(`fintrack-laporan-${month}.csv`, transactionsToCsv(filtered));
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">REKAP KEUANGAN</div>
          <h1>Laporan</h1>
          <p>Ringkasan keuangan untuk periode yang kamu pilih.</p>
        </div>
        <div className="heading-actions">
          <input
            type="month"
            className="month-field"
            value={month}
            onChange={(event) => setMonth(event.target.value || currentPeriod())}
          />
          <button type="button" className="btn btn-primary" onClick={exportCsv}>
            <Download size={16} /> Ekspor CSV
          </button>
        </div>
      </div>

      <div className="panel report-panel">
        <div className="report-icon">
          <FileBarChart size={27} />
        </div>
        <h2>Laporan keuangan {monthLabel(month)}</h2>
        <p>
          {summary.count} transaksi tercatat · pemasukan, pengeluaran, dan arus kas
          bersih.
        </p>
        <div className="report-numbers">
          <div>
            <span>Pemasukan</span>
            <b className="amount-income">{money(summary.income)}</b>
          </div>
          <div>
            <span>Pengeluaran</span>
            <b className="amount-expense">{money(summary.expense)}</b>
          </div>
          <div>
            <span>Arus kas bersih</span>
            <b>{money(summary.net)}</b>
          </div>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => window.print()}>
          <Printer size={15} /> Cetak / simpan PDF
        </button>
      </div>

      <div className="dashboard-grid" style={{ marginTop: 16 }}>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Pengeluaran per kategori</h2>
              <p>Rekap {monthLabel(month)}</p>
            </div>
          </div>
          {breakdown.length === 0 ? (
            <p className="empty-state">Belum ada pengeluaran pada periode ini.</p>
          ) : (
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
                      {summary.expense > 0
                        ? Math.round((slice.value / summary.expense) * 100)
                        : 0}
                      %
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Transaksi terbesar</h2>
              <p>Termasuk pemasukan dan pengeluaran</p>
            </div>
          </div>
          {biggest.length === 0 ? (
            <p className="empty-state">Belum ada transaksi pada periode ini.</p>
          ) : (
            <table className="mini-table">
              <thead>
                <tr>
                  <th>Transaksi</th>
                  <th>Tanggal</th>
                  <th>Nominal</th>
                </tr>
              </thead>
              <tbody>
                {biggest.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      {tx.title}
                      <small className="table-sub">{tx.category}</small>
                    </td>
                    <td>{tx.date}</td>
                    <td className={tx.type === "income" ? "amount-income" : "amount-expense"}>
                      {tx.type === "income" ? "+" : "−"}
                      {money(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
