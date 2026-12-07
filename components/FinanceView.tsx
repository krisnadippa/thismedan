"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { formatRibuan, formatRupiah, parseRibuan, TransactionType } from "@/lib/types";
import { IconCalendar, IconChevronLeft, IconChevronRight, IconPlus, IconX } from "./Icons";
import { BrutalCalendar } from "./BrutalCalendar";

const BULAN_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function parseTxDetails(deskripsi: string) {
  let text = deskripsi || "";
  let metode = "-";
  const metodeMatch = text.match(/^\[(Cash|Transfer|QRIS)\]\s*/i);
  if (metodeMatch) {
    metode = metodeMatch[1];
    text = text.slice(metodeMatch[0].length);
  }

  let kamar = "-";
  let penghuni = "-";
  let keterangan = text;

  const sewaMatch = text.match(
    /^(Sewa|Perpanjangan)\s+(\d+\s+(?:bulan|tahun))\s+(?:kamar\s+)?(.+?)\s*\(([^)]+)\)/i
  );
  if (sewaMatch) {
    keterangan = `${sewaMatch[1]} ${sewaMatch[2]}`;
    kamar = sewaMatch[3].trim();
    penghuni = sewaMatch[4].trim();
  }

  return { metode, kamar, penghuni, keterangan };
}

export function FinanceView() {
  const { properties, rooms, tenants, transactions, addTransaction } = useStore();

  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(
    Number(new Date().toISOString().slice(0, 4))
  );
  const [filterProp, setFilterProp] = useState<string>("all");
  const [filterTipe, setFilterTipe] = useState<"all" | "pemasukan" | "pengeluaran">("all");
  const [showAdd, setShowAdd] = useState(false);

  // Form
  const [txPropId, setTxPropId] = useState(properties[0]?.id ?? "");
  const [txTipe, setTxTipe] = useState<TransactionType>("pemasukan");
  const [txKategori, setTxKategori] = useState("Sewa Kamar");
  const [txDeskripsi, setTxDeskripsi] = useState("");
  const [txJumlah, setTxJumlah] = useState("");
  const [txTanggal, setTxTanggal] = useState(
    new Date().toISOString().split("T")[0]
  );

  const filteredTx = transactions.filter((t) => {
    const matchMonth = !selectedMonth || t.tanggal.startsWith(selectedMonth);
    const matchProp = filterProp === "all" || t.propertyId === filterProp;
    const matchTipe = filterTipe === "all" || t.tipe === filterTipe;
    return matchMonth && matchProp && matchTipe;
  });

  const totalPemasukan = filteredTx
    .filter((t) => t.tipe === "pemasukan")
    .reduce((sum, t) => sum + t.jumlah, 0);

  const totalPengeluaran = filteredTx
    .filter((t) => t.tipe === "pengeluaran")
    .reduce((sum, t) => sum + t.jumlah, 0);

  const saldoBersih = totalPemasukan - totalPengeluaran;

  const masukCash = filteredTx
    .filter((t) => t.tipe === "pemasukan" && t.deskripsi.includes("[Cash]"))
    .reduce((sum, t) => sum + t.jumlah, 0);

  const masukTransfer = filteredTx
    .filter((t) => t.tipe === "pemasukan" && t.deskripsi.includes("[Transfer]"))
    .reduce((sum, t) => sum + t.jumlah, 0);

  const masukQris = filteredTx
    .filter((t) => t.tipe === "pemasukan" && t.deskripsi.includes("[QRIS]"))
    .reduce((sum, t) => sum + t.jumlah, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txPropId || !txJumlah || !txDeskripsi.trim()) return;
    addTransaction({
      propertyId: txPropId,
      tanggal: txTanggal,
      tipe: txTipe,
      kategori: txKategori,
      deskripsi: txDeskripsi.trim(),
      jumlah: Number(txJumlah),
    });
    setTxDeskripsi("");
    setTxJumlah("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Laporan Keuangan
          </h1>
          <p className="text-sm text-[#444444]">
            Pilih bulan untuk melihat ringkasan pemasukan, pengeluaran, dan saldo bersih.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 bg-[#F4C430] text-[#111111] text-sm font-black brutal-btn flex items-center gap-2 self-start sm:self-auto"
        >
          <IconPlus size={16} /> Catat Transaksi
        </button>
      </div>

      {/* Month & Property Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setMonthPickerOpen((o) => !o)}
            className="flex items-center gap-2 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl px-3.5 py-2 text-xs font-mono font-black shadow-[0px_2px_0px_#18191F]"
          >
            <IconCalendar size={15} />
            <span>
              {selectedMonth.length === 4
                ? `TAHUNAN: ${selectedMonth}`
                : `BULAN: ${selectedMonth}`}
            </span>
          </button>

          {monthPickerOpen && (
            <div className="absolute left-0 top-full mt-2 z-40 w-64 bg-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_5px_0px_#18191F] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#18191F]">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y - 1)}
                  className="p-1 bg-[#FFF4CC] border-2 border-[#18191F] rounded-lg"
                >
                  <IconChevronLeft size={14} />
                </button>
                <span className="text-xs font-mono font-black">
                  {pickerYear}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y + 1)}
                  className="p-1 bg-[#FFF4CC] border-2 border-[#18191F] rounded-lg"
                >
                  <IconChevronRight size={14} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedMonth(String(pickerYear));
                  setMonthPickerOpen(false);
                }}
                className={`w-full py-1.5 text-xs font-mono font-black rounded-lg border-2 ${
                  selectedMonth === String(pickerYear)
                    ? "bg-[#00C6AE] text-[#18191F] border-[#18191F]"
                    : "bg-[#FFF4CC] text-[#18191F] border-[#18191F] hover:bg-[#FFBD12]"
                }`}
              >
                Semua Bulan ({pickerYear})
              </button>
              <div className="grid grid-cols-3 gap-1.5">
                {BULAN_SHORT.map((label, idx) => {
                  const mm = String(idx + 1).padStart(2, "0");
                  const val = `${pickerYear}-${mm}`;
                  const active = selectedMonth === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(val);
                        setMonthPickerOpen(false);
                      }}
                      className={`py-1.5 text-xs font-mono font-bold rounded-lg border-2 ${
                        active
                          ? "bg-[#F95A2C] text-[#FFFFFF] border-[#18191F]"
                          : "bg-[#FFF4F1] text-[#18191F] border-transparent hover:border-[#18191F] hover:bg-[#FFBD12]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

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
          value={filterTipe}
          onChange={(e) =>
            setFilterTipe(e.target.value as "all" | "pemasukan" | "pengeluaran")
          }
          className="px-3 py-2 text-xs font-bold brutal-input"
        >
          <option value="all">Semua Transaksi</option>
          <option value="pemasukan">Semua Pemasukan</option>
          <option value="pengeluaran">Semua Pengeluaran</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#A9D6BE] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-5">
          <span className="text-xs font-mono font-bold uppercase">
            Total Pemasukan
          </span>
          <div className="text-2xl font-black font-mono mt-2">
            {formatRupiah(totalPemasukan)}
          </div>
        </div>

        <div className="bg-[#EAB8F5] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-5">
          <span className="text-xs font-mono font-bold uppercase">
            Total Pengeluaran
          </span>
          <div className="text-2xl font-black font-mono mt-2">
            {formatRupiah(totalPengeluaran)}
          </div>
        </div>

        <div className="bg-[#F4C430] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-5">
          <span className="text-xs font-mono font-bold uppercase">
            Saldo Bersih
          </span>
          <div className="text-2xl font-black font-mono mt-2">
            {formatRupiah(saldoBersih)}
          </div>
        </div>
      </div>

      {/* Tracking Uang Masuk per Metode */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="brutal-card-sm p-4 flex items-center justify-between">
          <span className="text-xs font-mono font-bold uppercase">
            Masuk via Cash
          </span>
          <span className="font-mono font-black text-sm">
            {formatRupiah(masukCash)}
          </span>
        </div>
        <div className="brutal-card-sm p-4 flex items-center justify-between">
          <span className="text-xs font-mono font-bold uppercase">
            Masuk via Transfer
          </span>
          <span className="font-mono font-black text-sm">
            {formatRupiah(masukTransfer)}
          </span>
        </div>
        <div className="brutal-card-sm p-4 flex items-center justify-between">
          <span className="text-xs font-mono font-bold uppercase">
            Masuk via QRIS
          </span>
          <span className="font-mono font-black text-sm">
            {formatRupiah(masukQris)}
          </span>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="brutal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111111] text-[#FFFFFF] text-xs font-mono uppercase">
                <th className="p-3.5 font-bold">Tanggal</th>
                <th className="p-3.5 font-bold">Properti</th>
                <th className="p-3.5 font-bold">Kamar</th>
                <th className="p-3.5 font-bold">Penghuni</th>
                <th className="p-3.5 font-bold">Metode</th>
                <th className="p-3.5 font-bold">Kategori</th>
                <th className="p-3.5 font-bold text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#111111] text-sm">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center font-bold">
                    Belum ada transaksi pada bulan {selectedMonth}.
                  </td>
                </tr>
              ) : (
                filteredTx.map((tx) => {
                  const prop = properties.find((p) => p.id === tx.propertyId);
                  const details = parseTxDetails(tx.deskripsi);
                  const matchedTenant =
                    details.penghuni !== "-"
                      ? tenants.find(
                          (t) =>
                            t.propertyId === tx.propertyId &&
                            t.nama.toLowerCase() ===
                              details.penghuni.toLowerCase()
                        )
                      : undefined;
                  const latestRoom = matchedTenant
                    ? rooms.find((r) => r.id === matchedTenant.roomId)
                    : undefined;
                  const displayKamar = latestRoom?.nomorKamar ?? details.kamar;
                  return (
                    <tr key={tx.id} className="hover:bg-[#FFFDF7]">
                      <td className="p-3.5 font-mono text-xs font-bold whitespace-nowrap">
                        {tx.tanggal}
                      </td>
                      <td className="p-3.5 font-bold text-xs">
                        {prop?.nama ?? "-"}
                      </td>
                      <td className="p-3.5 font-mono text-xs font-black">
                        {displayKamar}
                      </td>
                      <td className="p-3.5 text-xs font-bold">
                        {details.penghuni}
                      </td>
                      <td className="p-3.5">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-[#FFF4CC] border border-[#111111] rounded">
                          {details.metode}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`text-[11px] font-mono font-bold px-2 py-0.5 border border-[#111111] ${
                            tx.tipe === "pemasukan"
                              ? "bg-[#A9D6BE]"
                              : "bg-[#FF6B6B]"
                          }`}
                        >
                          {tx.kategori}
                        </span>
                        <div className="text-[11px] text-[#555555] mt-0.5">
                          {details.keterangan}
                        </div>
                      </td>
                      <td className="p-3.5 text-right font-mono font-black whitespace-nowrap">
                        {tx.tipe === "pemasukan" ? "+" : "-"}{" "}
                        {formatRupiah(tx.jumlah)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Catat Transaksi */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#111111] shadow-[6px_6px_0px_#111111] w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#111111] mb-4">
              <h3 className="text-lg font-black">Catat Transaksi Keuangan</h3>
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
                  value={txPropId}
                  onChange={(e) => setTxPropId(e.target.value)}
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
                    Tipe
                  </label>
                  <select
                    value={txTipe}
                    onChange={(e) =>
                      setTxTipe(e.target.value as TransactionType)
                    }
                    className="w-full px-3 py-2 text-sm brutal-input font-bold"
                  >
                    <option value="pemasukan">Pemasukan</option>
                    <option value="pengeluaran">Pengeluaran</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    Tanggal
                  </label>
                  <BrutalCalendar value={txTanggal} onChange={setTxTanggal} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={txKategori}
                  onChange={(e) => setTxKategori(e.target.value)}
                  placeholder="Sewa Kamar / Listrik / Perawatan"
                  className="w-full px-3 py-2 text-sm brutal-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Deskripsi *
                </label>
                <input
                  required
                  type="text"
                  value={txDeskripsi}
                  onChange={(e) => setTxDeskripsi(e.target.value)}
                  placeholder="Keterangan transaksi"
                  className="w-full px-3 py-2 text-sm brutal-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">
                  Jumlah (Rp) *
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  value={formatRibuan(txJumlah)}
                  onChange={(e) => setTxJumlah(parseRibuan(e.target.value))}
                  placeholder="500.000"
                  className="w-full px-3 py-2 text-sm brutal-input font-mono"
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
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
