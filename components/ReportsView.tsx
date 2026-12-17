"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { ReportStatus, TenantReport } from "@/lib/types";
import { IconChevronLeft, IconPlus, IconX } from "./Icons";

interface ReportsViewProps {
  searchQuery: string;
}

export function ReportsView({ searchQuery }: ReportsViewProps) {
  const { properties, rooms, reports, addReport, updateReportStatus } =
    useStore();

  const [filterProp, setFilterProp] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [showAdd, setShowAdd] = useState(false);
  const [selectedReport, setSelectedReport] = useState<TenantReport | null>(
    null
  );

  // Form
  const [repPropId, setRepPropId] = useState(properties[0]?.id ?? "");
  const [repRoomId, setRepRoomId] = useState("");
  const [repNama, setRepNama] = useState("");
  const [repKategori, setRepKategori] = useState("Kerusakan");
  const [repJudul, setRepJudul] = useState("");
  const [repDeskripsi, setRepDeskripsi] = useState("");

  const availableRooms = rooms.filter((r) => r.propertyId === repPropId);

  const filteredReports = reports
    .filter((r) => {
      if (r.kategori.includes("Pembayaran Sewa")) return false;
      const matchProp = filterProp === "all" || r.propertyId === filterProp;
      const matchStatus = filterStatus === "all" || r.status === filterStatus;
      const matchSearch =
        r.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.namaPenghuni.toLowerCase().includes(searchQuery.toLowerCase());
      return matchProp && matchStatus && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === "oldest") return a.tanggal.localeCompare(b.tanggal);
      const dateCmp = b.tanggal.localeCompare(a.tanggal);
      return dateCmp !== 0 ? dateCmp : b.id.localeCompare(a.id);
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repPropId || !repJudul.trim()) return;
    addReport({
      propertyId: repPropId,
      roomId: repRoomId || availableRooms[0]?.id || "",
      namaPenghuni: repNama.trim() || "Penghuni",
      kategori: repKategori,
      judul: repJudul.trim(),
      deskripsi: repDeskripsi.trim(),
      tanggal: new Date().toISOString().split("T")[0],
    });
    setRepJudul("");
    setRepDeskripsi("");
    setRepNama("");
    setShowAdd(false);
  };

  // FULL PAGE: Detail Laporan
  if (selectedReport) {
    const prop = properties.find((p) => p.id === selectedReport.propertyId);
    const room = rooms.find((r) => r.id === selectedReport.roomId);

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedReport(null)}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Detail Laporan
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              {prop?.nama} — Kamar {room?.nomorKamar ?? "-"}
            </p>
          </div>
        </div>

        <div className="brutal-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#18191F]">
            <span className="text-xs font-mono font-bold px-3 py-1 bg-[#00C6AE] border border-[#18191F] rounded-full">
              {selectedReport.kategori}
            </span>
            <span className="text-xs font-mono font-bold text-[#555555]">
              {selectedReport.tanggal}
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-black">{selectedReport.judul}</h2>
            <p className="text-sm text-[#333333] mt-2 whitespace-pre-line">
              {selectedReport.deskripsi || "Tidak ada deskripsi tambahan."}
            </p>
          </div>

          {selectedReport.gambar && (
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase block">
                Foto Keluhan
              </span>
              <img
                src={selectedReport.gambar}
                alt={selectedReport.judul}
                className="w-full max-h-[420px] object-contain bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl"
              />
            </div>
          )}

          <div className="pt-4 border-t-2 border-[#18191F] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono">
              Pelapor: <span className="font-black">{selectedReport.namaPenghuni}</span>
            </div>
            <select
              value={selectedReport.status}
              onChange={(e) => {
                const nextStatus = e.target.value as ReportStatus;
                updateReportStatus(selectedReport.id, nextStatus);
                setSelectedReport({ ...selectedReport, status: nextStatus });
              }}
              className="px-3 py-1.5 text-xs font-mono font-bold brutal-input"
            >
              <option value="Baru">Baru</option>
              <option value="Diproses">Diproses</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Manajemen Laporan
          </h1>
          <p className="text-sm text-[#444444]">
            Laporan masuk dari penghuni masing-masing properti.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 bg-[#F4C430] text-[#111111] text-sm font-black brutal-btn flex items-center gap-2 self-start sm:self-auto"
        >
          <IconPlus size={16} /> Catat Laporan
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filterProp}
          onChange={(e) => setFilterProp(e.target.value)}
          className="px-3 py-2 text-xs font-bold brutal-input"
        >
          <option value="all">Semua Properti</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "newest" | "oldest")}
          className="px-3 py-2 text-xs font-bold brutal-input"
        >
          <option value="newest">Terbaru</option>
          <option value="oldest">Terlama</option>
        </select>

        {(["all", "Baru", "Diproses", "Selesai"] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`px-3 py-1.5 text-xs font-bold border-2 border-[#111111] ${
              filterStatus === st
                ? "bg-[#111111] text-[#FFFFFF]"
                : "bg-[#FFFFFF] text-[#111111]"
            }`}
          >
            {st === "all" ? "Semua Status" : st}
          </button>
        ))}
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredReports.length === 0 ? (
          <div className="md:col-span-2 brutal-card p-10 text-center font-bold">
            Tidak ada laporan untuk filter ini.
          </div>
        ) : (
          filteredReports.map((rep) => {
            const prop = properties.find((p) => p.id === rep.propertyId);
            const room = rooms.find((r) => r.id === rep.roomId);

            return (
              <div
                key={rep.id}
                className="brutal-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-[#A9D6BE] border border-[#111111]">
                      {rep.kategori}
                    </span>
                    <span className="text-xs font-mono text-[#555555]">
                      {rep.tanggal}
                    </span>
                  </div>

                  <h3 className="font-black text-lg mt-2">{rep.judul}</h3>
                  <p className="text-sm text-[#333333] mt-1">{rep.deskripsi}</p>

                  {rep.gambar && (
                    <img
                      src={rep.gambar}
                      alt={rep.judul}
                      className="mt-3 h-36 w-full object-cover rounded-xl border-2 border-[#18191F]"
                    />
                  )}

                  <div className="mt-3 pt-3 border-t border-[#111111]/20 text-xs font-mono">
                    <span className="font-bold">{rep.namaPenghuni}</span> —{" "}
                    {prop?.nama} ({room?.nomorKamar ?? "-"})
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t-2 border-[#111111] gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReport(rep)}
                    className="px-3 py-1 bg-[#FFFFFF] text-xs font-black brutal-btn"
                  >
                    Lihat Detail
                  </button>
                  <select
                    value={rep.status}
                    onChange={(e) =>
                      updateReportStatus(rep.id, e.target.value as ReportStatus)
                    }
                    className={`px-2.5 py-1 text-xs font-mono font-bold border-2 border-[#111111] ${
                      rep.status === "Baru"
                        ? "bg-[#F4C430]"
                        : rep.status === "Diproses"
                        ? "bg-[#EAB8F5]"
                        : "bg-[#A9D6BE]"
                    }`}
                  >
                    <option value="Baru">Baru</option>
                    <option value="Diproses">Diproses</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Tambah Laporan */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#111111] shadow-[6px_6px_0px_#111111] w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#111111] mb-4">
              <h3 className="text-lg font-black">Catat Laporan Penghuni</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1 bg-[#FFFFFF] border-2 border-[#111111]"
              >
                <IconX size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Properti
                </label>
                <select
                  value={repPropId}
                  onChange={(e) => {
                    setRepPropId(e.target.value);
                    setRepRoomId("");
                  }}
                  className="w-full px-3 py-2 text-sm brutal-input font-bold"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    Kamar
                  </label>
                  <select
                    value={repRoomId}
                    onChange={(e) => setRepRoomId(e.target.value)}
                    className="w-full px-3 py-2 text-sm brutal-input font-mono"
                  >
                    {availableRooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nomorKamar}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    Kategori
                  </label>
                  <select
                    value={repKategori}
                    onChange={(e) => setRepKategori(e.target.value)}
                    className="w-full px-3 py-2 text-sm brutal-input"
                  >
                    <option value="Kerusakan">Kerusakan</option>
                    <option value="AC / Elektronik">AC / Elektronik</option>
                    <option value="WiFi / Jaringan">WiFi / Jaringan</option>
                    <option value="Air / Pipa">Air / Pipa</option>
                    <option value="Kebersihan">Kebersihan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Nama Penghuni
                </label>
                <input
                  type="text"
                  value={repNama}
                  onChange={(e) => setRepNama(e.target.value)}
                  placeholder="Nama pelapor"
                  className="w-full px-3 py-2 text-sm brutal-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Judul Laporan *
                </label>
                <input
                  required
                  type="text"
                  value={repJudul}
                  onChange={(e) => setRepJudul(e.target.value)}
                  placeholder="Contoh: Lampu kamar mandi mati"
                  className="w-full px-3 py-2 text-sm brutal-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Deskripsi
                </label>
                <textarea
                  rows={2}
                  value={repDeskripsi}
                  onChange={(e) => setRepDeskripsi(e.target.value)}
                  placeholder="Detail keluhan..."
                  className="w-full px-3 py-2 text-sm brutal-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#F4C430] text-xs font-black brutal-btn"
                >
                  Simpan Laporan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
