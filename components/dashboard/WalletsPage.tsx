"use client";

import { useState } from "react";
import {
  Banknote,
  CreditCard,
  Pencil,
  Plus,
  Target,
  Wallet as WalletIcon,
  X,
} from "lucide-react";
import { useDashboard } from "./context";
import { EmptyState, money } from "./common";
import { formatDate, todayISO } from "@/lib/format";
import type { Wallet } from "@/lib/types";

const walletIcon = (wallet: Wallet) => {
  const type = wallet.type.toLowerCase();
  if (type.includes("bank")) return CreditCard;
  if (type.includes("cash") || type.includes("tunai")) return Banknote;
  if (type.includes("tabung")) return Target;
  return WalletIcon;
};

const TONES = [
  { value: "navy", label: "Navy" },
  { value: "green", label: "Hijau" },
  { value: "blue", label: "Biru" },
  { value: "purple", label: "Ungu" },
];

const TYPES = ["Rekening bank", "Uang cash", "E-wallet", "Tabungan", "Investasi"];

export default function WalletsPage() {
  const { wallets, busy, addWallet, updateWallet } = useDashboard();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    type: TYPES[0],
    account_number: "",
    balance: "",
    tone: "navy",
  });

  const totalBalance = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  const largest = wallets.reduce(
    (top, wallet) => (wallet.balance > top.balance ? wallet : top),
    wallets[0] ?? { name: "—", balance: 0 },
  );

  const openForm = () => {
    setEditingId(null);
    setForm({
      name: "",
      type: TYPES[0],
      account_number: "",
      balance: "",
      tone: "navy",
    });
    setShowForm(true);
  };

  const openEdit = (wallet: Wallet) => {
    setEditingId(wallet.id);
    setForm({
      name: wallet.name,
      type: wallet.type,
      account_number: wallet.account_number,
      balance: String(wallet.balance),
      tone: wallet.tone,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const submit = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    const payload = {
      name: form.name,
      type: form.type,
      account_number: form.account_number,
      balance: Number(form.balance) || 0,
      tone: form.tone,
    };
    const saved = editingId
      ? await updateWallet(editingId, payload)
      : await addWallet(payload);
    setSaving(false);
    if (saved) closeForm();
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SUMBER DANA</div>
          <h1>Dompet &amp; Rekening</h1>
          <p>Kelola saldo dari seluruh tempat penyimpanan uangmu.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openForm}>
          <Plus size={16} /> Tambah dompet
        </button>
      </div>

      {wallets.length === 0 ? (
        <section className="panel">
          <EmptyState
            title="Belum ada dompet"
            description="Tambahkan rekening bank, e-wallet, atau uang tunai untuk mulai mencatat."
            action={
              <button type="button" className="btn btn-primary" onClick={openForm}>
                <Plus size={15} /> Tambah dompet
              </button>
            }
          />
        </section>
      ) : (
        <div className="wallet-grid">
          {wallets.map((wallet) => {
            const Icon = walletIcon(wallet);
            return (
              <div className="wallet-card" key={wallet.id}>
                <div className="wallet-card-top">
                  <span className={`wallet-symbol ${wallet.tone}`}>
                    <Icon size={20} />
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit dompet"
                    onClick={() => openEdit(wallet)}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
                <span className="wallet-type">{wallet.type}</span>
                <h3>{wallet.name}</h3>
                <span className="wallet-number">{wallet.account_number || "Tanpa nomor"}</span>
                <div className="wallet-balance-label">Saldo saat ini</div>
                <div className={`wallet-balance ${wallet.balance < 0 ? "amount-expense" : ""}`}>
                  {money(wallet.balance)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Ringkasan saldo</h2>
            <p>Distribusi saldo seluruh dompet</p>
          </div>
        </div>
        <div className="balance-summary">
          <div>
            <span>Total aset likuid</span>
            <b>{money(totalBalance)}</b>
          </div>
          <div>
            <span>Jumlah dompet aktif</span>
            <b>{wallets.length} dompet</b>
          </div>
          <div>
            <span>Saldo terbesar</span>
            <b>
              {largest.name} · {money(largest.balance)}
            </b>
          </div>
        </div>
        <p className="page-note">
          Terakhir diperbarui {formatDate(todayISO())}. Saldo berubah otomatis setiap
          transaksi ditambah atau dihapus.
        </p>
      </div>

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>{editingId ? "Edit dompet" : "Tambah dompet"}</h2>
                <p>
                  {editingId
                    ? "Perbarui informasi rekening atau sesuaikan saldo."
                    : "Buat sumber dana baru untuk mencatat transaksi."}
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={closeForm}>
                <X size={19} />
              </button>
            </div>

            <label>
              Nama dompet
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Contoh: Mandiri"
              />
            </label>
            <label>
              Jenis
              <select
                value={form.type}
                onChange={(event) =>
                  setForm((current) => ({ ...current, type: event.target.value }))
                }
              >
                {TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label>
              Nomor / keterangan
              <input
                value={form.account_number}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    account_number: event.target.value,
                  }))
                }
                placeholder="•••• 1234 atau Dompet fisik"
              />
            </label>
            <div className="form-grid">
              <label>
                {editingId ? "Saldo saat ini (Rp)" : "Saldo awal (Rp)"}
                <input
                  type="number"
                  value={form.balance}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, balance: event.target.value }))
                  }
                  placeholder="0"
                />
              </label>
              <label>
                Warna kartu
                <select
                  value={form.tone}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, tone: event.target.value }))
                  }
                >
                  {TONES.map((tone) => (
                    <option key={tone.value} value={tone.value}>
                      {tone.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={closeForm}>
                Batal
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void submit()}
                disabled={saving || busy?.key === "wallet"}
              >
                {editingId ? "Simpan perubahan" : "Simpan dompet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
