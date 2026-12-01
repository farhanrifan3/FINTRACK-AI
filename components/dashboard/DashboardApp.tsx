"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  FileBarChart,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  MoreHorizontal,
  ReceiptText,
  Search,
  Settings,
  Target,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { DashboardProvider, useDashboard } from "./context";
import DashboardHome from "./DashboardHome";
import ChatPage from "./ChatPage";
import TransactionsPage from "./TransactionsPage";
import AnalyticsPage from "./AnalyticsPage";
import ReceiptsPage from "./ReceiptsPage";
import WalletsPage from "./WalletsPage";
import BudgetsPage from "./BudgetsPage";
import ReportsPage from "./ReportsPage";
import SettingsPage from "./SettingsPage";
import { initials } from "@/lib/dashboard";
import type { DashboardData } from "@/lib/types";

type Page =
  | "Dashboard"
  | "AI Assistant"
  | "Transaksi"
  | "Analitik"
  | "Bukti Nota"
  | "Dompet & Rekening"
  | "Anggaran"
  | "Laporan"
  | "Pengaturan";

const NAV: Array<{ name: Page; icon: LucideIcon; group: string }> = [
  { name: "Dashboard", icon: LayoutDashboard, group: "MENU UTAMA" },
  { name: "AI Assistant", icon: MessageCircle, group: "MENU UTAMA" },
  { name: "Transaksi", icon: ArrowLeftRight, group: "MENU UTAMA" },
  { name: "Analitik", icon: ChartNoAxesCombined, group: "MENU UTAMA" },
  { name: "Bukti Nota", icon: ReceiptText, group: "KEUANGAN" },
  { name: "Dompet & Rekening", icon: Wallet, group: "KEUANGAN" },
  { name: "Anggaran", icon: Target, group: "KEUANGAN" },
  { name: "Laporan", icon: FileBarChart, group: "LAINNYA" },
  { name: "Pengaturan", icon: Settings, group: "LAINNYA" },
];

const GROUPS = ["MENU UTAMA", "KEUANGAN", "LAINNYA"];

function Sidebar({
  page,
  onNavigate,
  mobileOpen,
  closeMobile,
}: {
  page: Page;
  onNavigate: (page: Page) => void;
  mobileOpen: boolean;
  closeMobile: () => void;
}) {
  const { profile, signOut } = useDashboard();
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (workspaceRef.current && !workspaceRef.current.contains(e.target as Node)) {
        setWorkspaceOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWorkspaceOpen(false);
    };
    document.addEventListener("pointerdown", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <>
      {mobileOpen && <div className="mobile-scrim" onClick={closeMobile} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Wallet size={21} />
          </div>
          <div>
            <div className="brand-name">
              FINTRACK<span> AI</span>
            </div>
            <div className="brand-caption">PERSONAL FINANCE</div>
          </div>
          <button type="button" className="icon-btn mobile-close" onClick={closeMobile}>
            <X size={18} />
          </button>
        </div>

        <div className="workspace-wrap" ref={workspaceRef}>
          <button
            type="button"
            className="workspace"
            onClick={() => setWorkspaceOpen(!workspaceOpen)}
            aria-expanded={workspaceOpen}
            aria-haspopup="menu"
            title="Menu workspace"
          >
            <div className="workspace-avatar">{initials(profile.full_name)}</div>
            <div className="workspace-copy">
              <b>Personal workspace</b>
              <small>Data tersimpan</small>
            </div>
            <ChevronDown
              size={15}
              className={`workspace-chevron ${workspaceOpen ? "open" : ""}`}
            />
          </button>
          {workspaceOpen && (
            <div className="workspace-menu" role="menu">
              <div className="workspace-menu-head">
                <b>{profile.full_name}</b>
                <small>{profile.email}</small>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onNavigate("Pengaturan");
                  setWorkspaceOpen(false);
                  closeMobile();
                }}
              >
                <Settings size={15} /> Pengaturan akun
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setWorkspaceOpen(false);
                  closeMobile();
                  void signOut();
                }}
              >
                <LogOut size={15} /> Keluar
              </button>
            </div>
          )}
        </div>

        {GROUPS.map((group) => (
          <div className="nav-group" key={group}>
            <div className="nav-label">{group}</div>
            {NAV.filter((item) => item.group === group).map((item) => (
              <button
                type="button"
                key={item.name}
                onClick={() => {
                  onNavigate(item.name);
                  closeMobile();
                }}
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
            <div className="help-icon">
              <CircleHelp size={17} />
            </div>
            <b>Butuh bantuan?</b>
            <p>Pelajari cara mengelola keuangan dengan AI.</p>
            <button type="button" onClick={() => onNavigate("AI Assistant")}>
              Tanya Fintrack <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="profile-row">
            <div className="profile-avatar">{initials(profile.full_name)}</div>
            <div className="profile-info">
              <b>{profile.full_name}</b>
              <small>{profile.email}</small>
            </div>
            <button
              type="button"
              className="icon-btn small"
              title="Keluar dari akun"
              onClick={() => void signOut()}
            >
              <LogOut size={16} />
            </button>
            <button
              type="button"
              className="icon-btn small"
              title="Pengaturan"
              onClick={() => onNavigate("Pengaturan")}
            >
              <MoreHorizontal size={17} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function Shell() {
  const { profile, banner, setBanner, busy } = useDashboard();
  const [page, setPage] = useState<Page>("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const navigate = (next: Page) => setPage(next);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const content = (() => {
    switch (page) {
      case "Dashboard":
        return <DashboardHome onNavigate={(next) => navigate(next as Page)} />;
      case "AI Assistant":
        return <ChatPage onNavigate={(next) => navigate(next as Page)} />;
      case "Transaksi":
        return <TransactionsPage externalQuery={search} />;
      case "Analitik":
        return <AnalyticsPage onNavigate={(next) => navigate(next as Page)} />;
      case "Bukti Nota":
        return <ReceiptsPage />;
      case "Dompet & Rekening":
        return <WalletsPage />;
      case "Anggaran":
        return <BudgetsPage />;
      case "Laporan":
        return <ReportsPage />;
      case "Pengaturan":
        return <SettingsPage />;
      default:
        return null;
    }
  })();

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        onNavigate={navigate}
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn menu-toggle"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              Workspace <span>/</span> <b>{page}</b>
            </div>
          </div>
          <div className="topbar-actions">
            {busy && (
              <span className="busy-pill">
                <Loader2 size={13} className="animate-spin" /> {busy.label}
              </span>
            )}
            <div className="search-box">
              <Search size={16} />
              <input
                ref={searchRef}
                placeholder="Cari transaksi, kategori..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && search.trim()) {
                    navigate("Transaksi");
                  }
                }}
              />
              <kbd>⌘ K</kbd>
            </div>
            <button type="button" className="icon-btn notification" title="Notifikasi">
              <Bell size={18} />
              <i />
            </button>
            <div className="top-avatar" title={profile.full_name}>
              {initials(profile.full_name)}
            </div>
          </div>
        </header>

        {banner && (
          <div className={`app-banner ${banner.tone}`} role="status">
            <span>{banner.message}</span>
            <button type="button" onClick={() => setBanner(null)} aria-label="Tutup">
              <X size={14} />
            </button>
          </div>
        )}

        {content}

        <footer className="app-footer">
          <span>© 2026 FINTRACK AI</span>
          <span>Personal finance, made simpler with AI.</span>
          <span className="live-tag">
            <i /> DATA TERSIMPAN
          </span>
        </footer>
      </main>
    </div>
  );
}

export default function DashboardApp({ initialData }: { initialData: DashboardData }) {
  return (
    <DashboardProvider initialData={initialData}>
      <Shell />
    </DashboardProvider>
  );
}
