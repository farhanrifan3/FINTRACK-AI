"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Fuel,
  ShoppingBag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Utensils,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { formatDate, rupiah } from "@/lib/format";
import { sourceLabel } from "@/lib/dashboard";
import type { Transaction } from "@/lib/types";
import { PERIODS, type AnalyticsPeriod } from "@/lib/dashboard";

export const money = rupiah;

export function StatCard({
  title,
  value,
  change,
  positive,
  icon: Icon,
  tone,
  sub,
}: {
  title: string;
  value: string;
  change: string;
  positive: boolean;
  icon: LucideIcon;
  tone: "green" | "orange" | "blue" | "purple";
  sub: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <span className={`stat-icon ${tone}`}>
          <Icon size={18} />
        </span>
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

export function PeriodTabs({
  period,
  setPeriod,
}: {
  period: string;
  setPeriod: (value: string) => void;
}) {
  return (
    <div className="period-tabs">
      {PERIODS.map((item) => (
        <button
          key={item}
          type="button"
          className={period === item ? "selected" : ""}
          onClick={() => setPeriod(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

const iconFor = (category: string): LucideIcon => {
  if (category === "Makanan") return Utensils;
  if (category === "Transportasi") return Fuel;
  if (category === "Tagihan") return Wifi;
  if (category === "Honorarium" || category === "Proyek") return BriefcaseBusiness;
  return ShoppingBag;
};

export function TransactionTable({
  transactions,
  onDelete,
}: {
  transactions: Transaction[];
  onDelete?: (id: string) => void;
}) {
  return (
    <div className="table-scroll">
      <table className="transaction-table">
        <thead>
          <tr>
            <th>TRANSAKSI</th>
            <th>KATEGORI</th>
            <th>TANGGAL</th>
            <th>DOMPET</th>
            <th>NOMINAL</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const Icon = iconFor(tx.category);
            return (
              <tr key={tx.id}>
                <td>
                  <div className="transaction-name">
                    <span className={`transaction-icon ${tx.type}`}>
                      <Icon size={17} />
                    </span>
                    <div>
                      <b>{tx.title}</b>
                      <small>
                        {tx.id.slice(0, 8)} · {sourceLabel(tx.source)}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="category-pill">{tx.category}</span>
                </td>
                <td>{formatDate(tx.date)}</td>
                <td>{tx.wallet}</td>
                <td className={tx.type === "income" ? "amount-income" : "amount-expense"}>
                  {tx.type === "income" ? (
                    <ArrowUpRight size={13} />
                  ) : (
                    <ArrowDownRight size={13} />
                  )}{" "}
                  {money(tx.amount)}
                </td>
                <td>
                  {onDelete ? (
                    <button
                      type="button"
                      className="icon-btn small danger-icon"
                      title="Hapus transaksi"
                      onClick={() => onDelete(tx.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <b className="empty-title">{title}</b>
      <p>{description}</p>
      {action}
    </div>
  );
}

export type { AnalyticsPeriod };
