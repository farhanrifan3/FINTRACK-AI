"use client";

import { useEffect, useState } from "react";
import { Download, LogOut, ShieldCheck } from "lucide-react";
import { useDashboard } from "./context";
import { initials } from "@/lib/dashboard";
import { downloadCsv, transactionsToCsv } from "@/lib/csv";
import { todayISO } from "@/lib/format";

const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"];

export default function SettingsPage() {
  const {
    profile,
    transactions,
    busy,
    updateProfile,
    signOut,
    notify,
  } = useDashboard();
  const [form, setForm] = useState({
    full_name: profile.full_name,
    currency: profile.currency,
    timezone: profile.timezone,
  });
  const [notifications, setNotifications] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      full_name: profile.full_name,
      currency: profile.currency,
      timezone: profile.timezone,
    });
  }, [profile]);

  useEffect(() => {
    const stored = window.localStorage.getItem("fintrack:budget-notifications");
    if (stored !== null) setNotifications(stored === "1");
  }, []);

  const toggleNotifications = () => {
    const next = !notifications;
    setNotifications(next);
    window.localStorage.setItem("fintrack:budget-notifications", next ? "1" : "0");
  };

  const save = async () => {
    setSaving(true);
    await updateProfile(form);
    setSaving(false);
  };

  const exportAll = () => {
    if (transactions.length === 0) {
      notify("info", "Belum ada transaksi untuk diekspor.");
      return;
    }
    downloadCsv(
      `fintrack-semua-transaksi-${todayISO()}.csv`,
      transactionsToCsv(transactions),
    );
    notify("success", "Seluruh transaksi diekspor ke CSV.");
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
            <div>
              <b>{profile.full_name}</b>
              <p>{profile.email}</p>
              <span className="status-pill success">Akun terverifikasi sesi</span>
            </div>
          </div>

          <label>
            Nama lengkap
            <input
              value={form.full_name}
              onChange={(event) =>
                setForm((current) => ({ ...current, full_name: event.target.value }))
              }
            />
          </label>
          <label>
            Email
            <input value={profile.email} readOnly disabled />
          </label>
          <label>
            Mata uang
            <select
              value={form.currency}
              onChange={(event) =>
                setForm((current) => ({ ...current, currency: event.target.value }))
              }
            >
              <option value="IDR">IDR — Rupiah Indonesia</option>
            </select>
          </label>
          <label>
            Zona waktu
            <select
              value={form.timezone}
              onChange={(event) =>
                setForm((current) => ({ ...current, timezone: event.target.value }))
              }
            >
              {TIMEZONES.map((timezone) => (
                <option key={timezone}>{timezone}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void save()}
            disabled={saving || busy?.key === "profile"}
          >
            Simpan perubahan
          </button>
        </section>

        <section className="panel settings-panel">
          <h2>Preferensi</h2>
          <div className="setting-row">
            <div>
              <b>Notifikasi anggaran</b>
              <small>Preferensi tersimpan di perangkat ini.</small>
            </div>
            <button
              type="button"
              className={`toggle ${notifications ? "on" : ""}`}
              onClick={toggleNotifications}
              aria-label="Ubah notifikasi anggaran"
            >
              <i />
            </button>
          </div>
          <div className="setting-row">
            <div>
              <b>Konfirmasi transaksi AI</b>
              <small>Draft chat dan OCR tidak langsung mengubah saldo.</small>
            </div>
            <span className="status-pill success">Aktif</span>
          </div>
          <div className="setting-row">
            <div>
              <b>Bahasa aplikasi</b>
              <small>Bahasa antarmuka.</small>
            </div>
            <b>Indonesia</b>
          </div>
          <div className="setting-row">
            <div>
              <b>Penyimpanan</b>
              <small>Transaksi, dompet, anggaran, nota, dan chat tersimpan di PostgreSQL.</small>
            </div>
            <span className="status-pill success">
              <ShieldCheck size={11} /> RLS aktif
            </span>
          </div>

          <h2 className="settings-section-title">Data &amp; akun</h2>
          <p className="page-note">
            Total {transactions.length} transaksi tercatat. Ekspor kapan saja untuk
            cadangan pribadi.
          </p>
          <div className="settings-actions">
            <button type="button" className="btn btn-outline" onClick={exportAll}>
              <Download size={15} /> Ekspor semua data
            </button>
            <button
              type="button"
              className="btn btn-outline danger-btn"
              onClick={() => void signOut()}
            >
              <LogOut size={15} /> Keluar dari akun
            </button>
          </div>
          <p className="page-note">
            Sesi ini terhubung ke Supabase Auth. Keluar akan mengakhiri sesi di
            perangkat ini.
          </p>
        </section>
      </div>
    </div>
  );
}
