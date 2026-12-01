"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useDashboard } from "./context";
import { EmptyState, money } from "./common";
import { budgetUsage, currentPeriod, monthLabel } from "@/lib/dashboard";
import type { Budget } from "@/lib/types";

export default function BudgetsPage() {
  const { budgets, categories, transactions, busy, addBudget, updateBudget, deleteBudget } =
    useDashboard();
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [limit, setLimit] = useState("");
  const period = currentPeriod();

  const withUsage = useMemo(
    () =>
      budgets.map((budget) => ({
        ...budget,
        used: budgetUsage(budget, transactions),
      })),
    [budgets, transactions],
  );

  const totalLimit = withUsage.reduce((sum, budget) => sum + budget.limit, 0);
  const totalUsed = withUsage.reduce((sum, budget) => sum + budget.used, 0);
  const remaining = totalLimit - totalUsed;

  const available = categories.filter(
    (category) => !budgets.some((budget) => budget.category_id === category.id),
  );

  const [editingId, setEditingId] = useState<string | null>(null);

  const openForm = (budget?: Budget) => {
    if (budget) {
      setEditingId(budget.id);
      setCategoryId(budget.category_id);
      setLimit(budget.limit.toString());
    } else {
      setEditingId(null);
      if (available.length === 0) return;
      setCategoryId(available[0].id);
      setLimit("");
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const submit = async () => {
    const amount = Number(limit);
    if (!categoryId || !Number.isFinite(amount) || amount <= 0) return;
    setSaving(true);

    const saved = editingId
      ? await updateBudget(editingId, { limit: Math.round(amount) })
      : await addBudget({ category_id: categoryId, limit: Math.round(amount), period });

    setSaving(false);
    if (saved) closeForm();
  };

  const remove = async (id: string, name: string) => {
    if (!window.confirm(`Hapus anggaran ${name}? Transaksi tetap tersimpan.`)) return;
    await deleteBudget(id);
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">KONTROL PENGELUARAN</div>
          <h1>Anggaran</h1>
          <p>Atur batas pengeluaran dan pantau penggunaannya.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openForm()}
          disabled={available.length === 0}
          title={
            available.length === 0
              ? "Semua kategori sudah memiliki anggaran bulan ini"
              : undefined
          }
        >
          <Plus size={16} /> Buat anggaran
        </button>
      </div>

      <div className="budget-summary">
        <div>
          <span>Total anggaran · {monthLabel(period)}</span>
          <b>{money(totalLimit)}</b>
        </div>
        <div>
          <span>Sudah digunakan</span>
          <b>{money(totalUsed)}</b>
        </div>
        <div>
          <span>Sisa anggaran</span>
          <b className={remaining >= 0 ? "amount-income" : "amount-expense"}>
            {money(remaining)}
          </b>
        </div>
      </div>

      {withUsage.length === 0 ? (
        <section className="panel">
          <EmptyState
            title="Belum ada anggaran"
            description="Buat batas pengeluaran per kategori agar lebih mudah mengontrol belanja."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openForm()}
                disabled={available.length === 0}
              >
                <Plus size={15} /> Buat anggaran
              </button>
            }
          />
        </section>
      ) : (
        <div className="budget-grid">
          {withUsage.map((budget) => {
            const percent = budget.limit > 0 ? (budget.used / budget.limit) * 100 : 0;
            const over = budget.used > budget.limit;
            return (
              <div className="panel budget-card" key={budget.id}>
                <div className="budget-top">
                  <div>
                    <h3>{budget.name}</h3>
                    <small>Anggaran bulanan</small>
                  </div>
                  <button
                    type="button"
                    className="icon-btn small"
                    title="Edit anggaran"
                    onClick={() => openForm(budget)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn small danger-icon"
                    title={`Hapus anggaran ${budget.name}`}
                    onClick={() => void remove(budget.id, budget.name)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="budget-amount">
                  {money(budget.used)} <span>/ {money(budget.limit)}</span>
                </div>
                <div className="progress-track">
                  <div
                    style={{
                      width: `${Math.min(Math.max(percent, 0), 100)}%`,
                      background: over ? "#C2533F" : budget.color,
                    }}
                  />
                </div>
                <div className="budget-foot">
                  <span>{Math.round(percent)}% terpakai</span>
                  <b className={over ? "amount-expense" : undefined}>
                    {over
                      ? `Lewat ${money(budget.used - budget.limit)}`
                      : `${money(budget.limit - budget.used)} tersisa`}
                  </b>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>{editingId ? "Edit anggaran" : "Buat anggaran"}</h2>
                <p>Berlaku untuk {monthLabel(period)}.</p>
              </div>
              <button type="button" className="icon-btn" onClick={closeForm}>
                <X size={19} />
              </button>
            </div>

            <label>
              Kategori
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={!!editingId}
              >
                {editingId && (
                  <option value={categoryId}>
                    {budgets.find((b) => b.id === editingId)?.name || "Kategori"}
                  </option>
                )}
                {!editingId && available.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Batas pengeluaran (Rp)
              <input
                type="number"
                min="1"
                value={limit}
                onChange={(event) => setLimit(event.target.value)}
                placeholder="1000000"
              />
            </label>
            <p className="page-note">
              Penggunaan anggaran dihitung otomatis dari transaksi pengeluaran pada
              kategori dan bulan yang sama.
            </p>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={closeForm}>
                Batal
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void submit()}
                disabled={saving || busy?.key === "budget"}
              >
                Simpan anggaran
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
