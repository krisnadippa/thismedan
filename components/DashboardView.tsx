"use client";

import React from "react";
import { useStore } from "@/lib/store";
import {
  formatBulanIndo,
  formatRupiah,
  formatTanggalIndo,
  getDaysUntil,
} from "@/lib/types";
import {
  IconAlert,
  IconBuilding,
  IconCalendar,
  IconCheck,
  IconChevronRight,
  IconUsers,
} from "./Icons";
import { NavTab } from "./AdminShell";

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { properties, rooms, tenants, reports, transactions, markTenantPaid } =
    useStore();

  const totalRooms = rooms.length;
  const occupiedRooms = new Set(tenants.map((t) => t.roomId)).size;
  const occupancyRate =
    totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthlyIncome = transactions
    .filter((t) => t.tipe === "pemasukan" && t.tanggal.startsWith(currentMonth))
    .reduce((sum, t) => sum + t.jumlah, 0);

  const dueTenants = tenants
    .filter((t) => t.tipeSewa === "bulanan")
    .map((t) => ({
      ...t,
      daysLeft: getDaysUntil(t.jatuhTempoBerikutnya),
    }))
    .filter((t) => t.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const newReports = reports.filter((r) => r.status !== "Selesai").slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            Ringkasan Kost
          </h1>
          <p className="text-sm text-[#444444] mt-1">
            Pantau okupansi, pengingat bayar bulanan, dan laporan masuk.
          </p>
        </div>
        <span className="text-xs font-mono font-bold px-3 py-1.5 bg-[#FFFFFF] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] self-start sm:self-auto">
          PERIODE: {formatBulanIndo(currentMonth)}
        </span>
      </div>

      {/* Top KPI Grid (Brutalist Accent Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Sunny Yellow Card */}
        <div className="bg-[#FFBD12] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              Okupansi Kamar
            </span>
            <IconBuilding size={18} />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black font-mono">
              {occupiedRooms}/{totalRooms}
            </div>
            <p className="text-xs font-bold mt-1">
              {occupancyRate}% terisi di {properties.length} properti
            </p>
          </div>
        </div>

        {/* Vibrant Orange-Red Card */}
        <div className="bg-[#F95A2C] text-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              Pemasukan Bulan Ini
            </span>
            <IconCalendar size={18} />
          </div>
          <div className="mt-4">
            <div className="text-2xl sm:text-3xl font-black font-mono truncate">
              {formatRupiah(monthlyIncome)}
            </div>
            <p className="text-xs font-bold mt-1 opacity-90">
              Total sewa masuk {currentMonth}
            </p>
          </div>
        </div>

        {/* Teal Card - Due Reminders */}
        <div className="bg-[#00C6AE] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              Pengingat Bayar
            </span>
            <IconUsers size={18} />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black font-mono">
              {dueTenants.length}
            </div>
            <p className="text-xs font-bold mt-1">
              Penghuni bulanan jatuh tempo
            </p>
          </div>
        </div>

        {/* White Card - Reports */}
        <div className="brutal-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              Laporan Aktif
            </span>
            <IconAlert size={18} />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black font-mono">
              {reports.filter((r) => r.status !== "Selesai").length}
            </div>
            <p className="text-xs font-bold text-[#555555] mt-1">
              Menunggu penanganan admin
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pengingat Bayar Otomatis */}
        <div className="lg:col-span-7 brutal-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-[#111111]">
            <div>
              <h2 className="text-lg font-black">Pengingat Bayar Bulanan</h2>
              <p className="text-xs text-[#555555]">
                Otomatis muncul H-7 sebelum tanggal jatuh tempo berikutnya.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("penghuni")}
              className="text-xs font-bold px-3 py-1.5 bg-[#FFFFFF] brutal-btn flex items-center gap-1"
            >
              Semua <IconChevronRight size={14} />
            </button>
          </div>

          {dueTenants.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-[#111111] bg-[#FFFDF7]">
              <p className="text-sm font-bold">
                Semua tagihan bulanan masih aman.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dueTenants.map((tenant) => {
                const prop = properties.find((p) => p.id === tenant.propertyId);
                const room = rooms.find((r) => r.id === tenant.roomId);
                const isOverdue = tenant.daysLeft < 0;
                return (
                  <div
                    key={tenant.id}
                    className="p-3.5 bg-[#FFFDF7] border-2 border-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-sm">{tenant.nama}</span>
                        <span className="text-xs font-mono px-2 py-0.5 bg-[#A9D6BE] border border-[#111111] font-bold">
                          {room?.nomorKamar} - {prop?.nama}
                        </span>
                      </div>
                      <div className="text-xs font-mono mt-1 flex items-center gap-2">
                        <span>
                          Jatuh tempo: {formatTanggalIndo(tenant.jatuhTempoBerikutnya)}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 font-bold border border-[#111111] ${
                            isOverdue ? "bg-[#FF6B6B] text-[#111111]" : "bg-[#F4C430]"
                          }`}
                        >
                          {isOverdue
                            ? `Terlambat ${Math.abs(tenant.daysLeft)} hari`
                            : tenant.daysLeft === 0
                            ? "Hari ini"
                            : `H-${tenant.daysLeft}`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={tenant.daysLeft > 0}
                      onClick={() => onNavigate("penagihan")}
                      className={`px-3 py-1.5 text-xs font-bold brutal-btn flex items-center gap-1.5 self-start sm:self-auto shrink-0 ${
                        tenant.daysLeft > 0
                          ? "bg-[#E5E5E5] text-[#888888] cursor-not-allowed opacity-70"
                          : "bg-[#111111] text-[#FFFFFF]"
                      }`}
                    >
                      <IconCheck size={14} />{" "}
                      {tenant.daysLeft > 0 ? "Belum Jatuh Tempo" : "Bayar di Penagihan"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Laporan Masuk Terbaru */}
        <div className="lg:col-span-5 brutal-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-[#111111]">
            <div>
              <h2 className="text-lg font-black">Laporan Masuk</h2>
              <p className="text-xs text-[#555555]">
                Keluhan & permintaan penghuni terbaru.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("laporan")}
              className="text-xs font-bold px-3 py-1.5 bg-[#FFFFFF] brutal-btn flex items-center gap-1"
            >
              Kelola <IconChevronRight size={14} />
            </button>
          </div>

          {newReports.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-[#111111] bg-[#FFFDF7]">
              <p className="text-sm font-bold">Tidak ada laporan aktif.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {newReports.map((rep) => {
                const prop = properties.find((p) => p.id === rep.propertyId);
                const room = rooms.find((r) => r.id === rep.roomId);
                return (
                  <div
                    key={rep.id}
                    className="p-3 bg-[#FFFDF7] border-2 border-[#111111]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm leading-snug">
                        {rep.judul}
                      </span>
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-0.5 border border-[#111111] shrink-0 ${
                          rep.status === "Baru"
                            ? "bg-[#F4C430]"
                            : "bg-[#EAB8F5]"
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#555555] mt-1">
                      {rep.namaPenghuni} ({room?.nomorKamar}) - {prop?.nama}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
