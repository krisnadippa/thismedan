"use client";

import React, { useState } from "react";
import {
  IconAlert,
  IconBed,
  IconBell,
  IconBuilding,
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconHome,
  IconMenu,
  IconSearch,
  IconSettings,
  IconUsers,
  IconWallet,
  IconX,
} from "./Icons";
import { useStore } from "@/lib/store";
import { getDaysUntil } from "@/lib/types";

export type NavTab =
  | "dashboard"
  | "properti"
  | "kamar"
  | "penghuni"
  | "penagihan"
  | "laporan"
  | "keuangan"
  | "pengaturan";

interface AdminShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenDueBilling?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: IconHome },
  { id: "properti", label: "Properti", icon: IconBuilding },
  { id: "kamar", label: "Kamar", icon: IconBed },
  { id: "penghuni", label: "Penghuni", icon: IconUsers },
  { id: "penagihan", label: "Penagihan", icon: IconCalendar },
  { id: "laporan", label: "Laporan Masuk", icon: IconAlert },
  { id: "keuangan", label: "Transaksi", icon: IconWallet },
  { id: "pengaturan", label: "Pengaturan", icon: IconSettings },
];

export function AdminShell({
  activeTab,
  onSelectTab,
  onOpenDueBilling,
  searchQuery,
  onSearchChange,
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { tenants, reports } = useStore();

  const dueSoonCount = tenants.filter(
    (t) => t.tipeSewa === "bulanan" && getDaysUntil(t.jatuhTempoBerikutnya) <= 7
  ).length;
  const newReportsCount = reports.filter((r) => r.status === "Baru").length;
  const totalNotif = dueSoonCount + newReportsCount;

  const handleNavClick = (id: NavTab) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#FFF4F1] text-[#18191F]">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#FFFFFF] border-r-2 border-[#18191F] flex flex-col justify-between transition-all duration-200 shrink-0 ${
          collapsed ? "lg:w-[74px]" : "lg:w-60"
        } ${
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b-2 border-[#18191F]">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 bg-[#FFBD12] border-2 border-[#18191F] rounded-xl shadow-[0px_2px_0px_#18191F] flex items-center justify-center shrink-0">
                <IconBuilding size={18} />
              </div>
              {!collapsed && (
                <span className="font-black tracking-tight text-lg whitespace-nowrap">
                  KOSTMEDAN
                </span>
              )}
            </div>

            {/* Mobile close */}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-lg"
              aria-label="Tutup menu"
            >
              <IconX size={16} />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold rounded-xl transition-colors border-2 ${
                    isActive
                      ? "bg-[#F95A2C] text-[#FFFFFF] border-[#18191F] shadow-[0px_3px_0px_#18191F]"
                      : "bg-transparent text-[#18191F] border-transparent hover:bg-[#FFF4CC] hover:border-[#18191F]"
                  } ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
                >
                  <Icon size={19} className="shrink-0" />
                  <span
                    className={`whitespace-nowrap ${
                      collapsed ? "lg:hidden" : ""
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Collapse Toggle (Desktop) */}
        <div className="p-3 border-t-2 border-[#111111] hidden lg:flex items-center justify-between">
          {!collapsed && (
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              Admin v1.0
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className={`p-2 bg-[#FFFFFF] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#F4C430] transition-colors ${
              collapsed ? "mx-auto" : ""
            }`}
            title={collapsed ? "Buka Sidebar" : "Tutup Sidebar"}
            aria-label={collapsed ? "Buka Sidebar" : "Tutup Sidebar"}
          >
            {collapsed ? (
              <IconChevronRight size={16} />
            ) : (
              <IconChevronLeft size={16} />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 lg:px-8 border-b-2 border-[#111111] bg-[#FFFDF7] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 bg-[#FFFFFF] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
              aria-label="Buka menu"
            >
              <IconMenu size={18} />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs font-mono uppercase tracking-wider text-[#555555]">
                Panel Admin
              </span>
              <h2 className="text-sm font-black uppercase leading-tight">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-1 max-w-md justify-end">
            <div className="relative flex-1 max-w-xs">
              <IconSearch
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#111111]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari properti, kamar, penghuni..."
                className="w-full pl-9 pr-3 py-1.5 text-sm brutal-input"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl shadow-[0px_2px_0px_#18191F] hover:bg-[#FFBD12]"
                title="Notifikasi"
              >
                <IconBell size={18} />
                {totalNotif > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#18191F] text-[#FFBD12] text-[10px] font-mono font-bold rounded-full flex items-center justify-center">
                    {totalNotif}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 z-50 w-72 bg-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_5px_0px_#18191F] p-3 space-y-2">
                  <div className="text-[11px] font-mono font-black uppercase px-2 py-1 border-b-2 border-[#18191F]">
                    Notifikasi Admin
                  </div>
                  {dueSoonCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        if (onOpenDueBilling) {
                          onOpenDueBilling();
                        } else {
                          onSelectTab("penagihan");
                        }
                      }}
                      className="w-full text-left p-2.5 bg-[#FFF4CC] hover:bg-[#FFBD12] border-2 border-[#18191F] rounded-xl flex items-center justify-between gap-2 transition-colors"
                    >
                      <div>
                        <div className="text-xs font-black">Wajib Tagih</div>
                        <div className="text-[11px] text-[#444444]">
                          Lihat daftar perlu ditagih
                        </div>
                      </div>
                      <span className="px-2 py-0.5 bg-[#F95A2C] text-[#FFFFFF] text-xs font-mono font-black rounded-full border border-[#18191F]">
                        {dueSoonCount}
                      </span>
                    </button>
                  )}
                  {newReportsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onSelectTab("laporan");
                      }}
                      className="w-full text-left p-2.5 bg-[#FFF4F1] hover:bg-[#00C6AE] border-2 border-[#18191F] rounded-xl flex items-center justify-between gap-2 transition-colors"
                    >
                      <div>
                        <div className="text-xs font-black">
                          Laporan Keluhan
                        </div>
                        <div className="text-[11px] text-[#444444]">
                          Keluhan baru dari penghuni
                        </div>
                      </div>
                      <span className="px-2 py-0.5 bg-[#18191F] text-[#FFFFFF] text-xs font-mono font-black rounded-full">
                        {newReportsCount}
                      </span>
                    </button>
                  )}
                  {totalNotif === 0 && (
                    <div className="p-3 text-center text-xs font-bold text-[#555555]">
                      Semua aman, tidak ada notifikasi baru.
                    </div>
                  )}
                </div>
              )}
            </div>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex px-3 py-1.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl text-xs font-black shadow-[0px_2px_0px_#18191F] hover:bg-[#FFBD12] transition-colors"
            >
              Lihat Web
            </a>

            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/login";
              }}
              className="px-3 py-1.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl text-xs font-black shadow-[0px_2px_0px_#18191F] hover:bg-[#F95A2C] hover:text-[#FFFFFF] transition-colors"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 pb-24 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navbar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF] border-t-2 border-[#18191F] px-2 py-1.5 flex items-center justify-around">
          {(
            [
              { id: "dashboard", label: "Home", icon: IconHome },
              { id: "properti", label: "Properti", icon: IconBuilding },
              { id: "kamar", label: "Kamar", icon: IconBed },
              { id: "penagihan", label: "Tagihan", icon: IconCalendar },
              { id: "keuangan", label: "Transaksi", icon: IconWallet },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl text-[10px] font-black transition-colors ${
                  isActive
                    ? "bg-[#F95A2C] text-[#FFFFFF] border-2 border-[#18191F]"
                    : "text-[#18191F]"
                }`}
              >
                <Icon size={18} />
                <span className="mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
