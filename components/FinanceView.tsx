"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import {
  FinanceTransaction,
  formatRibuan,
  formatRupiah,
  parseRibuan,
  PaymentMethod,
  TransactionType,
} from "@/lib/types";
import { IconCalendar, IconChevronLeft, IconChevronRight, IconPlus } from "./Icons";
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
  } else {
    const genericMatch = text.match(/^(.*?)\s+kamar\s+(.+?)\s*\(([^)]+)\)/i);
    if (genericMatch) {
      keterangan = genericMatch[1].trim() || "Transaksi";
      kamar = genericMatch[2].trim();
      penghuni = genericMatch[3].trim();
    }
  }

  return { metode, kamar, penghuni, keterangan };
}

export function FinanceView() {
  const {
    properties,
    rooms,
    tenants,
    transactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    isSyncing,
  } = useStore();

  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(
    Number(new Date().toISOString().slice(0, 4))
  );
  const [filterProp, setFilterProp] = useState<string>("all");
  const [filterTipe, setFilterTipe] = useState<"all" | "pemasukan" | "pengeluaran">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "amount">("newest");
  const [showAdd, setShowAdd] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [confirmDeleteTx, setConfirmDeleteTx] =
    useState<FinanceTransaction | null>(null);
  const [previewBuktiTx, setPreviewBuktiTx] =
    useState<FinanceTransaction | null>(null);
  const [loadingBukti, setLoadingBukti] = useState(false);

  const handleOpenBukti = async (tx: FinanceTransaction) => {
    setPreviewBuktiTx(tx);
    if (tx.buktiBayar) return;
    setLoadingBukti(true);
    try {
      const res = await fetch(`/api/media?type=bukti&id=${encodeURIComponent(tx.id)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setPreviewBuktiTx((prev) =>
            prev && prev.id === tx.id ? { ...prev, buktiBayar: json.data } : prev
          );
        }
      }
    } catch {
      // Abaikan jika gagal
    } finally {
      setLoadingBukti(false);
    }
  };

  // Form
  const [txPropId, setTxPropId] = useState(properties[0]?.id ?? "");
  const [txTipe, setTxTipe] = useState<TransactionType>("pemasukan");
  const [txKategori, setTxKategori] = useState("Sewa Kamar");
  const [txKamar, setTxKamar] = useState("");
  const [txPenghuni, setTxPenghuni] = useState("");
  const [txDurasi, setTxDurasi] = useState<number>(1);
  const [txMetode, setTxMetode] = useState<PaymentMethod>("Cash");
  const [txDeskripsi, setTxDeskripsi] = useState("");
  const [txJumlah, setTxJumlah] = useState("");
  const [txTanggal, setTxTanggal] = useState(
    new Date().toISOString().split("T")[0]
  );

  const filteredTx = transactions
    .filter((t) => {
      const matchMonth = !selectedMonth || t.tanggal.startsWith(selectedMonth);
      const matchProp = filterProp === "all" || t.propertyId === filterProp;
      const matchTipe = filterTipe === "all" || t.tipe === filterTipe;
      return matchMonth && matchProp && matchTipe;
    })
    .sort((a, b) => {
      if (sortBy === "oldest") {
        const d = a.tanggal.localeCompare(b.tanggal);
        return d !== 0 ? d : a.id.localeCompare(b.id);
      }
      if (sortBy === "amount") {
        return b.jumlah - a.jumlah;
      }
      const dateCmp = b.tanggal.localeCompare(a.tanggal);
      if (dateCmp !== 0) return dateCmp;
      return b.id.localeCompare(a.id);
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

  const openAddTx = () => {
    setEditingTxId(null);
    setTxPropId(properties[0]?.id ?? "");
    setTxTipe("pemasukan");
    setTxKategori("Sewa Kamar");
    setTxKamar("");
    setTxPenghuni("");
    setTxDurasi(1);
    setTxMetode("Cash");
    setTxDeskripsi("");
    setTxJumlah("");
    setTxTanggal(new Date().toISOString().split("T")[0]);
    setShowAdd(true);
  };

  const openEditTx = (tx: FinanceTransaction) => {
    const details = parseTxDetails(tx.deskripsi);
    setEditingTxId(tx.id);
    setTxPropId(tx.propertyId);
    setTxTipe(tx.tipe);
    setTxKategori(tx.kategori);
    setTxKamar(details.kamar !== "-" ? details.kamar : "");
    setTxPenghuni(details.penghuni !== "-" ? details.penghuni : "");
    setTxMetode(
      (["Cash", "Transfer", "QRIS"].includes(details.metode)
        ? details.metode
        : "Cash") as PaymentMethod
    );
    setTxDeskripsi(details.keterangan);
    setTxJumlah(String(tx.jumlah));
    setTxTanggal(tx.tanggal);
    setShowAdd(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txPropId || !txJumlah || isSyncing) return;
    const ket = txDeskripsi.trim() || "Sewa 1 bulan";
    const builtDeskripsi =
      txKamar.trim() || txPenghuni.trim()
        ? `[${txMetode}] ${ket} kamar ${txKamar.trim() || "-"} (${
            txPenghuni.trim() || "-"
          })`
        : `[${txMetode}] ${ket}`;

    const payload = {
      propertyId: txPropId,
      tanggal: txTanggal,
      tipe: txTipe,
      kategori: txKategori,
      deskripsi: builtDeskripsi,
      jumlah: Number(txJumlah),
    };
    if (editingTxId) {
      await updateTransaction(editingTxId, payload);
    } else {
      await addTransaction(payload);
    }
    setEditingTxId(null);
    setTxDeskripsi("");
    setTxJumlah("");
    setShowAdd(false);
  };

  // FULL PAGE: Catat / Edit Transaksi
  if (showAdd) {
    const propRooms = rooms.filter((r) => r.propertyId === txPropId);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAdd(false)}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {editingTxId ? "Edit Transaksi" : "Catat Transaksi Baru"}
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              Lengkapi properti, kamar, penghuni, metode pembayaran, dan nominal.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="brutal-card p-6 sm:p-8 space-y-5 w-full"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Properti *
              </label>
              <select
                value={txPropId}
                onChange={(e) => {
                  setTxPropId(e.target.value);
                  setTxKamar("");
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Kamar (Opsional)
              </label>
              <select
                value={txKamar}
                onChange={(e) => {
                  const selectedNomor = e.target.value;
                  setTxKamar(selectedNomor);
                  const matchedRoom = propRooms.find(
                    (r) => r.nomorKamar === selectedNomor
                  );
                  if (matchedRoom) {
                    const occ = tenants.find(
                      (t) => t.roomId === matchedRoom.id
                    );
                    if (occ) setTxPenghuni(occ.nama);
                    setTxJumlah(String(matchedRoom.hargaBulanan * txDurasi));
                    if (!txDeskripsi.trim()) {
                      setTxDeskripsi(`Perpanjangan ${txDurasi} bulan`);
                    }
                  }
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-bold"
              >
                <option value="">-- Pilih Kamar / Umum --</option>
                {propRooms.map((r) => (
                  <option key={r.id} value={r.nomorKamar}>
                    {r.nomorKamar}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Nama Penghuni (Opsional)
              </label>
              <input
                type="text"
                value={txPenghuni}
                onChange={(e) => setTxPenghuni(e.target.value)}
                placeholder="Nama penghuni"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Tipe
              </label>
              <select
                value={txTipe}
                onChange={(e) =>
                  setTxTipe(e.target.value as TransactionType)
                }
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                <option value="pemasukan">Pemasukan</option>
                <option value="pengeluaran">Pengeluaran</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Tanggal
              </label>
              <BrutalCalendar value={txTanggal} onChange={setTxTanggal} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Kategori
              </label>
              <input
                type="text"
                value={txKategori}
                onChange={(e) => setTxKategori(e.target.value)}
                placeholder="Sewa Kamar / Listrik / Perawatan"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Durasi Perpanjangan (Bulan)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={txDurasi}
                onChange={(e) => {
                  const d = Math.max(1, Number(e.target.value) || 1);
                  setTxDurasi(d);
                  const matchedRoom = propRooms.find(
                    (r) => r.nomorKamar === txKamar
                  );
                  if (matchedRoom) {
                    setTxJumlah(String(matchedRoom.hargaBulanan * d));
                    setTxDeskripsi(`Perpanjangan ${d} bulan`);
                  }
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-black"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Cash", "Transfer", "QRIS"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTxMetode(m)}
                    className={`py-2.5 text-xs font-black border-2 border-[#18191F] rounded-xl ${
                      txMetode === m ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Jumlah (Rp) *
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                value={formatRibuan(txJumlah)}
                onChange={(e) => setTxJumlah(parseRibuan(e.target.value))}
                placeholder="500.000"
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-black"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={txDeskripsi}
              onChange={(e) => setTxDeskripsi(e.target.value)}
              placeholder="Contoh: Sewa 1 bulan / Tagihan PLN"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn"
            >
              {editingTxId ? "Simpan Perubahan" : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Transaksi
          </h1>
          <p className="text-sm text-[#444444]">
            Pilih bulan atau tahun untuk melihat ringkasan pemasukan, pengeluaran, dan saldo bersih.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddTx}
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
                  // FULL PAGE: Catat / Edit Transaksi
  if (showAdd) {
    const propRooms = rooms.filter((r) => r.propertyId === txPropId);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAdd(false)}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {editingTxId ? "Edit Transaksi" : "Catat Transaksi Baru"}
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              Lengkapi properti, kamar, penghuni, metode pembayaran, dan nominal.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="brutal-card p-6 sm:p-8 space-y-5 w-full"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Properti *
              </label>
              <select
                value={txPropId}
                onChange={(e) => {
                  setTxPropId(e.target.value);
                  setTxKamar("");
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Kamar (Opsional)
              </label>
              <select
                value={txKamar}
                onChange={(e) => {
                  const selectedNomor = e.target.value;
                  setTxKamar(selectedNomor);
                  const matchedRoom = propRooms.find(
                    (r) => r.nomorKamar === selectedNomor
                  );
                  if (matchedRoom) {
                    const occ = tenants.find(
                      (t) => t.roomId === matchedRoom.id
                    );
                    if (occ) setTxPenghuni(occ.nama);
                    setTxJumlah(String(matchedRoom.hargaBulanan * txDurasi));
                    if (!txDeskripsi.trim()) {
                      setTxDeskripsi(`Perpanjangan ${txDurasi} bulan`);
                    }
                  }
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-bold"
              >
                <option value="">-- Pilih Kamar / Umum --</option>
                {propRooms.map((r) => (
                  <option key={r.id} value={r.nomorKamar}>
                    {r.nomorKamar}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Nama Penghuni (Opsional)
              </label>
              <input
                type="text"
                value={txPenghuni}
                onChange={(e) => setTxPenghuni(e.target.value)}
                placeholder="Nama penghuni"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Tipe
              </label>
              <select
                value={txTipe}
                onChange={(e) =>
                  setTxTipe(e.target.value as TransactionType)
                }
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                <option value="pemasukan">Pemasukan</option>
                <option value="pengeluaran">Pengeluaran</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Tanggal
              </label>
              <BrutalCalendar value={txTanggal} onChange={setTxTanggal} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Kategori
              </label>
              <input
                type="text"
                value={txKategori}
                onChange={(e) => setTxKategori(e.target.value)}
                placeholder="Sewa Kamar / Listrik / Perawatan"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Durasi Perpanjangan (Bulan)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={txDurasi}
                onChange={(e) => {
                  const d = Math.max(1, Number(e.target.value) || 1);
                  setTxDurasi(d);
                  const matchedRoom = propRooms.find(
                    (r) => r.nomorKamar === txKamar
                  );
                  if (matchedRoom) {
                    setTxJumlah(String(matchedRoom.hargaBulanan * d));
                    setTxDeskripsi(`Perpanjangan ${d} bulan`);
                  }
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-black"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Cash", "Transfer", "QRIS"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTxMetode(m)}
                    className={`py-2.5 text-xs font-black border-2 border-[#18191F] rounded-xl ${
                      txMetode === m ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Jumlah (Rp) *
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                value={formatRibuan(txJumlah)}
                onChange={(e) => setTxJumlah(parseRibuan(e.target.value))}
                placeholder="500.000"
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-black"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={txDeskripsi}
              onChange={(e) => setTxDeskripsi(e.target.value)}
              placeholder="Contoh: Sewa 1 bulan / Tagihan PLN"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn"
            >
              {editingTxId ? "Simpan Perubahan" : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    );
  }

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

        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "newest" | "oldest" | "amount")
          }
          className="px-3 py-2 text-xs font-bold brutal-input"
        >
          <option value="newest">Terbaru</option>
          <option value="oldest">Terlama</option>
          <option value="amount">Nominal Terbesar</option>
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
                <th className="p-3.5 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#111111] text-sm">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center font-bold">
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
                  // FULL PAGE: Catat / Edit Transaksi
  if (showAdd) {
    const propRooms = rooms.filter((r) => r.propertyId === txPropId);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAdd(false)}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {editingTxId ? "Edit Transaksi" : "Catat Transaksi Baru"}
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              Lengkapi properti, kamar, penghuni, metode pembayaran, dan nominal.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="brutal-card p-6 sm:p-8 space-y-5 w-full"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Properti *
              </label>
              <select
                value={txPropId}
                onChange={(e) => {
                  setTxPropId(e.target.value);
                  setTxKamar("");
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Kamar (Opsional)
              </label>
              <select
                value={txKamar}
                onChange={(e) => {
                  const selectedNomor = e.target.value;
                  setTxKamar(selectedNomor);
                  const matchedRoom = propRooms.find(
                    (r) => r.nomorKamar === selectedNomor
                  );
                  if (matchedRoom) {
                    const occ = tenants.find(
                      (t) => t.roomId === matchedRoom.id
                    );
                    if (occ) setTxPenghuni(occ.nama);
                    setTxJumlah(String(matchedRoom.hargaBulanan * txDurasi));
                    if (!txDeskripsi.trim()) {
                      setTxDeskripsi(`Perpanjangan ${txDurasi} bulan`);
                    }
                  }
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-bold"
              >
                <option value="">-- Pilih Kamar / Umum --</option>
                {propRooms.map((r) => (
                  <option key={r.id} value={r.nomorKamar}>
                    {r.nomorKamar}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Nama Penghuni (Opsional)
              </label>
              <input
                type="text"
                value={txPenghuni}
                onChange={(e) => setTxPenghuni(e.target.value)}
                placeholder="Nama penghuni"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Tipe
              </label>
              <select
                value={txTipe}
                onChange={(e) =>
                  setTxTipe(e.target.value as TransactionType)
                }
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                <option value="pemasukan">Pemasukan</option>
                <option value="pengeluaran">Pengeluaran</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Tanggal
              </label>
              <BrutalCalendar value={txTanggal} onChange={setTxTanggal} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Kategori
              </label>
              <input
                type="text"
                value={txKategori}
                onChange={(e) => setTxKategori(e.target.value)}
                placeholder="Sewa Kamar / Listrik / Perawatan"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Durasi Perpanjangan (Bulan)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={txDurasi}
                onChange={(e) => {
                  const d = Math.max(1, Number(e.target.value) || 1);
                  setTxDurasi(d);
                  const matchedRoom = propRooms.find(
                    (r) => r.nomorKamar === txKamar
                  );
                  if (matchedRoom) {
                    setTxJumlah(String(matchedRoom.hargaBulanan * d));
                    setTxDeskripsi(`Perpanjangan ${d} bulan`);
                  }
                }}
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-black"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Cash", "Transfer", "QRIS"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTxMetode(m)}
                    className={`py-2.5 text-xs font-black border-2 border-[#18191F] rounded-xl ${
                      txMetode === m ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Jumlah (Rp) *
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                value={formatRibuan(txJumlah)}
                onChange={(e) => setTxJumlah(parseRibuan(e.target.value))}
                placeholder="500.000"
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-black"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={txDeskripsi}
              onChange={(e) => setTxDeskripsi(e.target.value)}
              placeholder="Contoh: Sewa 1 bulan / Tagihan PLN"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn"
            >
              {editingTxId ? "Simpan Perubahan" : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    );
  }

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
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {(tx.buktiBayar || tx.hasBukti) && (
                            <button
                              type="button"
                              onClick={() => handleOpenBukti(tx)}
                              className="px-2.5 py-1 bg-[#00C6AE] text-[#FFFFFF] text-[11px] font-black brutal-btn"
                            >
                              Lihat Bukti
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditTx(tx)}
                            className="px-2.5 py-1 bg-[#FFF4CC] text-[11px] font-black brutal-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTx(tx)}
                            className="px-2.5 py-1 bg-[#F95A2C] text-[#FFFFFF] text-[11px] font-black brutal-btn"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Preview Bukti Pembayaran */}
      {previewBuktiTx && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewBuktiTx(null)}
        >
          <div
            className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-lg p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black">Bukti Pembayaran</h3>
                <p className="text-xs text-[#555555] font-semibold">
                  {previewBuktiTx.tanggal} • {formatRupiah(previewBuktiTx.jumlah)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBuktiTx(null)}
                className="px-3 py-1.5 bg-[#FFFFFF] text-xs font-black brutal-btn"
              >
                Tutup
              </button>
            </div>
            <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
              {loadingBukti ? (
                <div className="py-10 text-center text-xs font-bold text-[#555555]">
                  Memuat foto bukti pembayaran...
                </div>
              ) : !previewBuktiTx.buktiBayar ? (
                <div className="py-10 text-center text-xs font-bold text-[#555555]">
                  Foto bukti pembayaran tidak ditemukan.
                </div>
              ) : (
                (() => {
                  const raw = previewBuktiTx.buktiBayar;
                  let items: { label?: string; image: string }[] = [];
                  if (raw.startsWith("[")) {
                    try {
                      const parsed = JSON.parse(raw);
                      if (Array.isArray(parsed)) items = parsed;
                    } catch {
                      items = [{ image: raw }];
                    }
                  } else {
                    items = [{ image: raw }];
                  }
                  return items.map((item, idx) => (
                    <div
                      key={idx}
                      className="border-2 border-[#18191F] rounded-xl overflow-hidden bg-[#FFFFFF]"
                    >
                      {item.label && (
                        <div className="px-3 py-1.5 bg-[#FFF4CC] border-b-2 border-[#18191F] text-xs font-black">
                          Penghuni: {item.label}
                        </div>
                      )}
                      <img
                        src={item.image}
                        alt={item.label || "Bukti Pembayaran"}
                        className="w-full max-h-[55vh] object-contain"
                      />
                    </div>
                  ));
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Transaksi */}
      {confirmDeleteTx && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-black">Konfirmasi Hapus Transaksi</h3>
            <p className="text-sm text-[#333333]">
              Yakin ingin menghapus transaksi{" "}
              <span className="font-mono font-black">
                {formatRupiah(confirmDeleteTx.jumlah)}
              </span>{" "}
              ({confirmDeleteTx.tanggal})?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTx(null)}
                className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={async () => {
                  await deleteTransaction(confirmDeleteTx.id);
                  setConfirmDeleteTx(null);
                }}
                className="px-4 py-2 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn"
              >
                {isSyncing ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
