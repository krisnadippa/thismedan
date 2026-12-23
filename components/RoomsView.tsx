"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import {
  addMonthsToDate,
  addYearsToDate,
  BillingCycle,
  FASILITAS_OPTIONS,
  formatRibuan,
  formatRupiah,
  getDaysUntil,
  parseRibuan,
  PaymentMethod,
  Room,
} from "@/lib/types";
import { compressImage } from "@/lib/image";
import { BrutalCalendar } from "./BrutalCalendar";
import { RenewPaymentModal } from "./RenewPaymentModal";
import {
  IconBed,
  IconCheck,
  IconChevronLeft,
  IconPhone,
  IconPlus,
  IconUpload,
  IconUsers,
} from "./Icons";

interface RoomsViewProps {
  searchQuery: string;
  initialFilterProp?: string;
}

type RoomSubView = "list" | "add-room" | "edit-room" | "add-tenant";

export function RoomsView({
  searchQuery,
  initialFilterProp = "all",
}: RoomsViewProps) {
  const {
    properties,
    rooms,
    tenants,
    addRoom,
    updateRoom,
    deleteRoom,
    addTenant,
    updateTenant,
    removeTenant,
    markTenantPaid,
    addTransaction,
    billingSettings,
    isSyncing,
  } = useStore();

  const [filterProp, setFilterProp] = useState<string>(initialFilterProp);
  const [filterStatus, setFilterStatus] = useState<"all" | "empty" | "occupied">("all");
  const [sortBy, setSortBy] = useState<"room" | "newest" | "oldest">("room");
  const [subView, setSubView] = useState<RoomSubView>("list");
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [assignRoomId, setAssignRoomId] = useState<string | null>(null);
  const [confirmCheckoutId, setConfirmCheckoutId] = useState<string | null>(null);
  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState<Room | null>(null);
  const [renewTenantId, setRenewTenantId] = useState<string | null>(null);
  const [pendingDateEdit, setPendingDateEdit] = useState<{
    tenantId: string;
    label: string;
    tanggalMasuk: string;
    jatuhTempoBerikutnya: string;
  } | null>(null);
  const [recordExtensionTx, setRecordExtensionTx] = useState(true);
  const [extensionMetode, setExtensionMetode] = useState<PaymentMethod>("Cash");

  // Room Form State
  const [roomPropId, setRoomPropId] = useState(properties[0]?.id ?? "");
  const [roomNomor, setRoomNomor] = useState("");
  const [roomLantai, setRoomLantai] = useState("1");
  const [roomHargaBulanan, setRoomHargaBulanan] = useState("");
  const [roomHargaTahunan, setRoomHargaTahunan] = useState("");
  const [roomFasilitas, setRoomFasilitas] = useState<string[]>(["WiFi", "Kasur"]);
  const [customFasilitas, setCustomFasilitas] = useState("");
  const [roomGambar, setRoomGambar] = useState("");

  // Tenant Form State
  const [tenNama, setTenNama] = useState("");
  const [tenHp, setTenHp] = useState("");
  const [tenTipe, setTenTipe] = useState<BillingCycle>("bulanan");
  const [tenDurasi, setTenDurasi] = useState<number>(1);
  const [tenHargaKhusus, setTenHargaKhusus] = useState<string>("");
  const [tenMetode, setTenMetode] = useState<PaymentMethod>("Cash");
  const [tenBuktiBayar, setTenBuktiBayar] = useState<string>("");
  const [tenFotoKtp, setTenFotoKtp] = useState<string>("");
  const [tenMasuk, setTenMasuk] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [tenTanggalBayar, setTenTanggalBayar] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [tenCatatan, setTenCatatan] = useState("");

  const openAddRoom = () => {
    setEditingRoomId(null);
    setRoomPropId(filterProp !== "all" ? filterProp : properties[0]?.id ?? "");
    setRoomNomor("");
    setRoomLantai("1");
    setRoomHargaBulanan("");
    setRoomHargaTahunan("");
    setRoomFasilitas(["WiFi", "Kasur"]);
    setRoomGambar("");
    setSubView("add-room");
  };

  const openEditRoom = (room: Room) => {
    setEditingRoomId(room.id);
    setRoomPropId(room.propertyId);
    const lantaiMatch = room.nomorKamar.match(/(?:\(Lt\s*(\d+)\)|\/?\s*lt\s*(\d+))/i);
    if (lantaiMatch) {
      setRoomLantai(lantaiMatch[1] || lantaiMatch[2] || "1");
      setRoomNomor(room.nomorKamar.replace(lantaiMatch[0], "").trim());
    } else {
      setRoomLantai("1");
      setRoomNomor(room.nomorKamar);
    }
    setRoomHargaBulanan(String(room.hargaBulanan));
    setRoomHargaTahunan(String(room.hargaTahunan));
    setRoomFasilitas(room.fasilitas);
    setRoomGambar(room.gambar);
    setSubView("edit-room");
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 800, 0.72);
      setRoomGambar(compressed);
    } catch {
      // Abaikan jika gagal membaca gambar
    }
  };

  const toggleFasilitas = (item: string) => {
    setRoomFasilitas((prev) =>
      prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]
    );
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomPropId || !roomNomor.trim() || !roomHargaBulanan || isSyncing) return;
    const bulanan = Number(roomHargaBulanan);
    const tahunan = roomHargaTahunan
      ? Number(roomHargaTahunan)
      : bulanan * 11;
    const formattedNomor = `${roomNomor.trim()} (Lt ${roomLantai})`;
    const payload = {
      propertyId: roomPropId,
      nomorKamar: formattedNomor,
      hargaBulanan: bulanan,
      hargaTahunan: tahunan,
      fasilitas: roomFasilitas,
      gambar: roomGambar,
    };

    if (subView === "edit-room" && editingRoomId) {
      await updateRoom(editingRoomId, payload);
    } else {
      await addRoom(payload);
    }
    setSubView("list");
  };

  const handleAssignTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignRoomId || !tenNama.trim() || !tenHp.trim() || isSyncing) return;
    const room = rooms.find((r) => r.id === assignRoomId);
    if (!room) return;
    const existingOccupants = tenants.filter((t) => t.roomId === assignRoomId);
    const primaryOccupant = existingOccupants[0];

    await addTenant(
      {
        propertyId: room.propertyId,
        roomId: room.id,
        nama: tenNama.trim(),
        noHp: tenHp.trim(),
        tipeSewa: primaryOccupant ? primaryOccupant.tipeSewa : tenTipe,
        tanggalMasuk: primaryOccupant ? primaryOccupant.tanggalMasuk : tenMasuk,
        catatan: tenCatatan.trim(),
        fotoKtp: tenFotoKtp || undefined,
      },
      primaryOccupant ? 0 : tenDurasi,
      tenMetode,
      tenBuktiBayar || undefined,
      tenTanggalBayar,
      primaryOccupant ? primaryOccupant.jatuhTempoBerikutnya : undefined,
      !primaryOccupant && tenHargaKhusus ? Number(tenHargaKhusus) : undefined
    );
    setTenNama("");
    setTenHp("");
    setTenTipe("bulanan");
    setTenDurasi(1);
    setTenHargaKhusus("");
    setTenMetode("Cash");
    setTenBuktiBayar("");
    setTenFotoKtp("");
    setTenCatatan("");
    setAssignRoomId(null);
    setSubView("list");
  };

  const filteredRooms = rooms
    .filter((r) => {
      const matchProp = filterProp === "all" || r.propertyId === filterProp;
      const isOccupied = tenants.some((t) => t.roomId === r.id);
      const matchStatus =
        filterStatus === "all"
          ? true
          : filterStatus === "empty"
          ? !isOccupied
          : isOccupied;
      const matchSearch = r.nomorKamar
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchProp && matchStatus && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === "newest") return b.id.localeCompare(a.id);
      if (sortBy === "oldest") return a.id.localeCompare(b.id);
      return a.nomorKamar.localeCompare(b.nomorKamar, "id", {
        numeric: true,
        sensitivity: "base",
      });
    });

  const groupedRooms = properties
    .map((prop) => ({
      property: prop,
      items: filteredRooms.filter((r) => r.propertyId === prop.id),
    }))
    .filter((g) => g.items.length > 0);

  // FULL PAGE: Add / Edit Room (with Multi-Tenant Info & Checkout if occupied)
  if (subView === "add-room" || subView === "edit-room") {
    const currentOccupants =
      subView === "edit-room" && editingRoomId
        ? tenants.filter((t) => t.roomId === editingRoomId)
        : [];
    const hasOccupants = currentOccupants.length > 0;

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSubView("list")}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {subView === "edit-room"
                ? `Detail & Edit Kamar ${roomNomor}`
                : "Tambah Kamar Baru"}
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              {hasOccupants
                ? "Kelola data kamar, pantau status penghuni, tambah penghuni kedua, atau checkout."
                : "Pilih properti, atur nomor kamar, harga sewa, fasilitas, dan foto."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Edit / Tambah Kamar */}
          <form
            onSubmit={handleSaveRoom}
            className={`${
              hasOccupants ? "lg:col-span-7" : "lg:col-span-12"
            } brutal-card p-6 sm:p-8 space-y-5`}
          >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Properti *
              </label>
              <select
                required
                value={roomPropId}
                onChange={(e) => setRoomPropId(e.target.value)}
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
                Nomor / Nama Kamar *
              </label>
              <input
                required
                type="text"
                value={roomNomor}
                onChange={(e) => setRoomNomor(e.target.value)}
                placeholder="Contoh: A-04"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Lantai *
              </label>
              <select
                value={roomLantai}
                onChange={(e) => setRoomLantai(e.target.value)}
                className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
              >
                {["1", "2", "3", "4", "5"].map((lt) => (
                  <option key={lt} value={lt}>
                    Lantai {lt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Harga Bulanan (Rp) *
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                value={formatRibuan(roomHargaBulanan)}
                onChange={(e) => setRoomHargaBulanan(parseRibuan(e.target.value))}
                placeholder="1.200.000"
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Harga Tahunan (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={formatRibuan(roomHargaTahunan)}
                onChange={(e) => setRoomHargaTahunan(parseRibuan(e.target.value))}
                placeholder="Opsional (otomatis 11x)"
                className="w-full px-4 py-2.5 text-sm brutal-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-2">
              Fasilitas Kamar
            </label>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...FASILITAS_OPTIONS, ...roomFasilitas])).map(
                (fas) => {
                  const active = roomFasilitas.includes(fas);
                  return (
                    <button
                      key={fas}
                      type="button"
                      onClick={() => toggleFasilitas(fas)}
                      className={`px-3 py-1.5 text-xs font-bold border-2 border-[#18191F] rounded-xl transition-colors ${
                        active ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                      }`}
                    >
                      {fas}
                    </button>
                  );
                }
              )}
            </div>
            <div className="flex items-center gap-2 mt-3 max-w-sm">
              <input
                type="text"
                value={customFasilitas}
                onChange={(e) => setCustomFasilitas(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const val = customFasilitas.trim();
                    if (val && !roomFasilitas.includes(val)) {
                      setRoomFasilitas((prev) => [...prev, val]);
                    }
                    setCustomFasilitas("");
                  }
                }}
                placeholder="Tambah fasilitas lain (misal: Balkon)"
                className="flex-1 px-3 py-2 text-xs brutal-input"
              />
              <button
                type="button"
                onClick={() => {
                  const val = customFasilitas.trim();
                  if (val && !roomFasilitas.includes(val)) {
                    setRoomFasilitas((prev) => [...prev, val]);
                  }
                  setCustomFasilitas("");
                }}
                className="px-3.5 py-2 bg-[#FFBD12] text-xs font-black brutal-btn flex items-center gap-1"
              >
                <IconPlus size={14} /> Tambah
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Gambar Kamar
            </label>
            <label className="flex items-center gap-3 px-4 py-4 bg-[#FFF4CC] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
              <IconUpload size={18} />
              <span>
                {roomGambar
                  ? "Gambar dipilih (klik untuk ganti)"
                  : "Upload foto kamar"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </label>
            {roomGambar && (
              <img
                src={roomGambar}
                alt="Preview Kamar"
                className="mt-3 h-40 w-full object-cover rounded-xl border-2 border-[#18191F]"
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
            <button
              type="button"
              onClick={() => setSubView("list")}
              className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSyncing}
              className="px-6 py-2.5 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn disabled:opacity-60"
            >
              {isSyncing
                ? "Menyimpan..."
                : subView === "edit-room"
                ? "Simpan Perubahan"
                : "Simpan Kamar"}
            </button>
          </div>
        </form>

          {/* Informasi Penghuni & Checkout (jika kamar terisi) */}
          {hasOccupants && (() => {
            const primary = currentOccupants[0];
            const occDaysLeft = getDaysUntil(primary.jatuhTempoBerikutnya);

            return (
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black">
                    Penghuni Kamar ({currentOccupants.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setAssignRoomId(editingRoomId);
                      setSubView("add-tenant");
                    }}
                    className="px-3 py-1.5 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn flex items-center gap-1"
                  >
                    <IconPlus size={14} /> Tambah Penghuni
                  </button>
                </div>

                {/* 1 Kartu Tagihan & Jadwal Bersama untuk Kamar Ini */}
                <div className="brutal-card p-5 space-y-3.5 bg-[#FFF4CC]">
                  <div className="flex items-center justify-between pb-2 border-b-2 border-[#18191F]">
                    <span className="text-xs font-mono font-black uppercase">
                      Tagihan &amp; Jadwal Kamar
                    </span>
                    <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full">
                      {primary.tipeSewa}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl space-y-1">
                      <span className="text-[#555555] block font-bold">
                        Tanggal Masuk
                      </span>
                      <BrutalCalendar
                        value={primary.tanggalMasuk}
                        onChange={(newDate) => {
                          const dueDay = billingSettings?.dueDay || 1;
                          const nextDue =
                            primary.tipeSewa === "bulanan"
                              ? addMonthsToDate(newDate, 1, dueDay)
                              : addYearsToDate(newDate, 1);
                          setPendingDateEdit({
                            tenantId: primary.id,
                            label: `Ubah Tanggal Masuk menjadi ${newDate} (Jatuh Tempo: ${nextDue})`,
                            tanggalMasuk: newDate,
                            jatuhTempoBerikutnya: nextDue,
                          });
                        }}
                      />
                    </div>
                    <div className="p-2.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl space-y-1">
                      <span className="text-[#555555] block font-bold">
                        Jatuh Tempo (Edit)
                      </span>
                      <BrutalCalendar
                        value={primary.jatuhTempoBerikutnya}
                        onChange={(newDueDate) =>
                          setPendingDateEdit({
                            tenantId: primary.id,
                            label: `Ubah Jatuh Tempo menjadi ${newDueDate}`,
                            tanggalMasuk: primary.tanggalMasuk,
                            jatuhTempoBerikutnya: newDueDate,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="p-2.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl flex items-center justify-between text-xs">
                    <span className="font-bold uppercase">Status Kamar</span>
                    {occDaysLeft < 0 ? (
                      <span className="font-mono font-black px-2 py-0.5 bg-[#F95A2C] text-[#FFFFFF] border border-[#18191F] rounded-full">
                        Terlambat {Math.abs(occDaysLeft)} hr
                      </span>
                    ) : occDaysLeft <= 7 ? (
                      <span className="font-mono font-black px-2 py-0.5 bg-[#FFBD12] border border-[#18191F] rounded-full">
                        {occDaysLeft === 0 ? "Hari ini" : `H-${occDaysLeft}`}
                      </span>
                    ) : (
                      <span className="font-mono font-black px-2 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full">
                        Aman
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={occDaysLeft > 0}
                    onClick={() => setRenewTenantId(primary.id)}
                    className={`w-full py-2.5 text-xs font-black brutal-btn flex items-center justify-center gap-1.5 ${
                      occDaysLeft > 0
                        ? "bg-[#E5E5E5] text-[#888888] cursor-not-allowed opacity-70"
                        : "bg-[#00C6AE] text-[#18191F]"
                    }`}
                  >
                    <IconCheck size={14} />{" "}
                    {occDaysLeft > 0
                      ? "Belum Jatuh Tempo"
                      : "Tandai Lunas & Perpanjang"}
                  </button>
                </div>

                {/* Daftar Penghuni di Kamar */}
                <div className="space-y-2.5">
                  {currentOccupants.map((occ, idx) => (
                    <div
                      key={occ.id}
                      className="brutal-card p-3.5 bg-[#FFFFFF] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase text-[#555555]">
                          Penghuni #{idx + 1}
                        </span>
                        <div className="font-black text-sm truncate">
                          {occ.nama}
                        </div>
                        <div className="text-xs font-mono text-[#555555] flex items-center gap-1">
                          <IconPhone size={11} /> {occ.noHp}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmCheckoutId(occ.id)}
                        className="px-3 py-1.5 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn shrink-0"
                      >
                        Checkout
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Modal Konfirmasi Simpan Perubahan Tanggal */}
        {pendingDateEdit && (() => {
          const targetOcc = tenants.find(
            (t) => t.id === pendingDateEdit.tenantId
          );
          const targetRoom = targetOcc
            ? rooms.find((r) => r.id === targetOcc.roomId)
            : undefined;

          let monthsDiff = 0;
          if (targetOcc) {
            const oldD = new Date(targetOcc.jatuhTempoBerikutnya + "T00:00:00");
            const newD = new Date(pendingDateEdit.jatuhTempoBerikutnya + "T00:00:00");
            monthsDiff =
              (newD.getFullYear() - oldD.getFullYear()) * 12 +
              (newD.getMonth() - oldD.getMonth());
          }
          const extAmount =
            monthsDiff > 0 && targetRoom
              ? targetRoom.hargaBulanan * monthsDiff
              : 0;

          return (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-md p-6 space-y-4">
                <h3 className="text-lg font-black">Konfirmasi Simpan Perubahan</h3>
                <p className="text-sm text-[#333333]">
                  Yakin ingin menyimpan perubahan:{" "}
                  <span className="font-bold">{pendingDateEdit.label}</span>?
                </p>

                {monthsDiff > 0 && extAmount > 0 && (
                  <div className="p-3.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl space-y-2.5 text-xs">
                    <label className="flex items-start gap-2 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={recordExtensionTx}
                        onChange={(e) => setRecordExtensionTx(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        Catat sebagai perpanjangan{" "}
                        <span className="font-mono font-black">
                          {monthsDiff} bulan ({formatRupiah(extAmount)})
                        </span>{" "}
                        ke menu Transaksi
                      </span>
                    </label>
                    {recordExtensionTx && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {(["Cash", "Transfer", "QRIS"] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setExtensionMetode(m)}
                            className={`py-1.5 text-[11px] font-black border border-[#18191F] rounded-lg ${
                              extensionMetode === m
                                ? "bg-[#00C6AE]"
                                : "bg-[#FFFFFF]"
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingDateEdit(null)}
                    className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={async () => {
                      if (!targetOcc) return;
                      await updateTenant(pendingDateEdit.tenantId, {
                        nama: targetOcc.nama,
                        noHp: targetOcc.noHp,
                        catatan: targetOcc.catatan,
                        fotoKtp: targetOcc.fotoKtp,
                        tanggalMasuk: pendingDateEdit.tanggalMasuk,
                        jatuhTempoBerikutnya: pendingDateEdit.jatuhTempoBerikutnya,
                      });
                      if (
                        recordExtensionTx &&
                        monthsDiff > 0 &&
                        extAmount > 0 &&
                        targetRoom
                      ) {
                        await addTransaction({
                          propertyId: targetOcc.propertyId,
                          tanggal: new Date().toISOString().split("T")[0],
                          tipe: "pemasukan",
                          kategori: "Sewa Kamar",
                          deskripsi: `[${extensionMetode}] Perpanjangan ${monthsDiff} bulan ${targetRoom.nomorKamar} (${targetOcc.nama})`,
                          jumlah: extAmount,
                        });
                      }
                      setPendingDateEdit(null);
                    }}
                    className="px-4 py-2 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn"
                  >
                    {isSyncing ? "Menyimpan..." : "Ya, Simpan"}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Modal Konfirmasi Perpanjangan & Upload Bukti Bayar */}
        {renewTenantId && (() => {
          const targetOcc = currentOccupants.find((t) => t.id === renewTenantId);
          if (!targetOcc) return null;
          return (
            <RenewPaymentModal
              tenant={targetOcc}
              roomTenants={currentOccupants}
              room={rooms.find((r) => r.id === targetOcc.roomId)}
              onClose={() => setRenewTenantId(null)}
              onConfirm={(
                months,
                metode,
                tanggalBayar,
                buktiBayar,
                customAmount,
                isPartial
              ) => {
                markTenantPaid(
                  targetOcc.id,
                  months,
                  metode,
                  tanggalBayar,
                  buktiBayar,
                  customAmount,
                  isPartial
                );
                setRenewTenantId(null);
              }}
            />
          );
        })()}

        {/* Modal Konfirmasi Checkout */}
        {confirmCheckoutId && (() => {
          const targetOcc = currentOccupants.find(
            (t) => t.id === confirmCheckoutId
          );
          if (!targetOcc) return null;
          return (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-md p-6 space-y-4">
                <h3 className="text-lg font-black">Konfirmasi Checkout</h3>
                <p className="text-sm text-[#333333]">
                  Yakin ingin checkout{" "}
                  <span className="font-black">{targetOcc.nama}</span> dari{" "}
                  <span className="font-mono font-black">Kamar {roomNomor}</span>?
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCheckoutId(null)}
                    className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeTenant(confirmCheckoutId);
                      setConfirmCheckoutId(null);
                      if (currentOccupants.length <= 1) {
                        setSubView("list");
                      }
                    }}
                    className="px-4 py-2 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn"
                  >
                    Ya, Checkout
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // FULL PAGE: Input Penghuni
  if (subView === "add-tenant" && assignRoomId) {
    const targetRoom = rooms.find((r) => r.id === assignRoomId);
    const targetProp = properties.find((p) => p.id === targetRoom?.propertyId);
    const existingOccupants = tenants.filter((t) => t.roomId === assignRoomId);
    const isAdditionalTenant = existingOccupants.length > 0;

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setAssignRoomId(null);
              setSubView("list");
            }}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Input Penghuni Baru
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              {targetProp?.nama} — Kamar {targetRoom?.nomorKamar}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 brutal-card p-5 bg-[#FFF4CC] space-y-3 self-start">
            <span className="text-xs font-mono font-bold uppercase px-2.5 py-1 bg-[#FFFFFF] border-2 border-[#18191F] rounded-full inline-block">
              Ringkasan Kamar
            </span>
            <h2 className="text-2xl font-black font-mono">
              Kamar {targetRoom?.nomorKamar}
            </h2>
            <p className="text-sm font-bold">{targetProp?.nama}</p>
            <div className="pt-2 border-t-2 border-[#18191F] text-xs font-mono space-y-1">
              <div>
                Bulanan:{" "}
                <span className="font-black">
                  {formatRupiah(targetRoom?.hargaBulanan ?? 0)}
                </span>
              </div>
              <div>
                Tahunan:{" "}
                <span className="font-black">
                  {formatRupiah(targetRoom?.hargaTahunan ?? 0)}
                </span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleAssignTenant}
            className="lg:col-span-8 brutal-card p-6 sm:p-8 space-y-4"
          >
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Nama Lengkap *
              </label>
              <input
                required
                type="text"
                value={tenNama}
                onChange={(e) => setTenNama(e.target.value)}
                placeholder="Nama penghuni"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                No. HP / WhatsApp *
              </label>
              <input
                required
                type="text"
                value={tenHp}
                onChange={(e) => setTenHp(e.target.value)}
                placeholder="08xx-xxxx-xxxx"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
            {!isAdditionalTenant && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase mb-1.5">
                  Tipe Sewa
                </label>
                <select
                  value={tenTipe}
                  onChange={(e) => setTenTipe(e.target.value as BillingCycle)}
                  className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
                >
                  <option value="bulanan">Bulanan</option>
                  <option value="tahunan">Tahunan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1.5">
                  Tanggal Masuk
                </label>
                <BrutalCalendar value={tenMasuk} onChange={setTenMasuk} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1.5">
                  Tanggal Bayar
                </label>
                <BrutalCalendar
                  value={tenTanggalBayar}
                  onChange={setTenTanggalBayar}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Durasi Sewa ({tenTipe === "bulanan" ? "Bulan" : "Tahun"})
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={tenDurasi}
                  onChange={(e) =>
                    setTenDurasi(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-24 px-3 py-2 text-sm font-mono font-black brutal-input text-center"
                />
                <span className="text-xs font-mono font-bold">
                  {tenTipe === "bulanan" ? "Bulan" : "Tahun"}
                </span>
                <span className="text-xs font-mono font-bold ml-auto">
                  Total:{" "}
                  {formatRupiah(
                    tenHargaKhusus
                      ? Number(tenHargaKhusus)
                      : (tenTipe === "bulanan"
                          ? targetRoom?.hargaBulanan ?? 0
                          : targetRoom?.hargaTahunan ?? 0) * tenDurasi
                  )}
                </span>
              </div>
            </div>

            {Number(tenMasuk.split("-")[2]) !==
              (billingSettings?.dueDay || 1) && (
              <div className="p-4 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl space-y-2">
                <label className="block text-xs font-black uppercase">
                  Harga Khusus / Prorate Bulan Pertama (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatRibuan(tenHargaKhusus)}
                  onChange={(e) =>
                    setTenHargaKhusus(parseRibuan(e.target.value))
                  }
                  placeholder={`Kosongkan jika pakai harga normal (${formatRupiah(
                    targetRoom?.hargaBulanan ?? 0
                  )})`}
                  className="w-full px-4 py-2.5 text-sm brutal-input font-mono"
                />
                <p className="text-[11px] text-[#444444]">
                  Karena tanggal masuk bukan tanggal{" "}
                  {billingSettings?.dueDay || 1}, Anda bisa menentukan harga
                  khusus untuk bulan pertama. Bulan berikutnya otomatis kembali
                  ke harga normal kamar.
                </p>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Cash", "Transfer", "QRIS"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTenMetode(m)}
                    className={`py-2 text-xs font-black border-2 border-[#18191F] rounded-xl ${
                      tenMetode === m ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Upload Bukti Bayar (Opsional)
              </label>
              <label className="flex items-center gap-2.5 px-4 py-3 bg-[#FFF4CC] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
                <IconUpload size={16} />
                <span>
                  {tenBuktiBayar
                    ? "Bukti bayar terlampir (klik untuk ganti)"
                    : "Upload foto / screenshot bukti bayar"}
                </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const compressed = await compressImage(file, 800, 0.72);
                        setTenBuktiBayar(compressed);
                      } catch {
                        // Abaikan
                      }
                    }}
                  />
                </label>
              </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Upload Foto KTP (Opsional)
              </label>
              <label className="flex items-center gap-2.5 px-4 py-3 bg-[#FFF4F1] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
                <IconUpload size={16} />
                <span>
                  {tenFotoKtp
                    ? "Foto KTP terlampir (klik untuk ganti)"
                    : "Upload foto KTP anak kost"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressImage(file, 800, 0.72);
                      setTenFotoKtp(compressed);
                    } catch {
                      // Abaikan
                    }
                  }}
                />
              </label>
              {tenFotoKtp && (
                <img
                  src={tenFotoKtp}
                  alt="Preview KTP"
                  className="mt-2 h-28 object-contain rounded-xl border-2 border-[#18191F]"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Catatan
              </label>
              <input
                type="text"
                value={tenCatatan}
                onChange={(e) => setTenCatatan(e.target.value)}
                placeholder="Pekerjaan / Kampus / Catatan lain"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
              <button
                type="button"
                onClick={() => {
                  setAssignRoomId(null);
                  setSubView("list");
                }}
                className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn"
              >
                Simpan Penghuni
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Daftar Kamar</h1>
          <p className="text-sm text-[#444444]">
            Kelola kamar, harga, fasilitas, dan input penghuni baru.
          </p>
        </div>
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
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value as "all" | "empty" | "occupied")
            }
            className="px-3 py-2 text-xs font-bold brutal-input"
          >
            <option value="all">Semua Status</option>
            <option value="empty">Kamar Kosong</option>
            <option value="occupied">Sudah Terisi</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "room" | "newest" | "oldest")
            }
            className="px-3 py-2 text-xs font-bold brutal-input"
          >
            <option value="room">Urut Nomor Kamar</option>
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
          </select>
          <button
            type="button"
            onClick={openAddRoom}
            className="px-4 py-2.5 bg-[#F95A2C] text-[#FFFFFF] text-sm font-black brutal-btn flex items-center gap-2"
          >
            <IconPlus size={16} /> Tambah Kamar
          </button>
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <div className="brutal-card p-10 text-center font-bold">
          Belum ada kamar ditemukan.
        </div>
      ) : (
        <div className="space-y-8">
          {groupedRooms.map(({ property: prop, items }) => (
            <div key={prop.id} className="space-y-4">
              {filterProp === "all" && (
                <div className="flex items-center justify-between pb-2.5 border-b-2 border-[#18191F]">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 bg-[#FFBD12] border-2 border-[#18191F] rounded-full text-xs font-black">
                      {prop.nama}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#555555]">
                      {items.length} Kamar
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {items.map((room) => {
                  const roomOccupants = tenants.filter(
                    (t) => t.roomId === room.id
                  );
                  const occupant = roomOccupants[0];

                  return (
              <div
                key={room.id}
                className="brutal-card overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-36 bg-[#FFF4CC] border-b-2 border-[#18191F] relative flex items-center justify-center overflow-hidden">
                    {room.gambar ? (
                      <img
                        src={room.gambar}
                        alt={`Kamar ${room.nomorKamar}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[#18191F]/50">
                        <IconBed size={26} />
                        <span className="text-[11px] font-mono font-bold uppercase">
                          Kamar {room.nomorKamar}
                        </span>
                      </div>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 text-[11px] font-mono font-bold border border-[#18191F] rounded-full ${
                        occupant ? "bg-[#00C6AE]" : "bg-[#FFBD12]"
                      }`}
                    >
                      {occupant ? "TERISI" : "TERSEDIA"}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-black text-lg font-mono">
                        Kamar {room.nomorKamar}
                      </h3>
                      <span className="text-xs font-bold text-[#555555]">
                        {prop?.nama}
                      </span>
                    </div>

                    <div className="text-xs font-mono space-y-0.5">
                      <div className="font-black text-sm">
                        {formatRupiah(room.hargaBulanan)}{" "}
                        <span className="font-normal text-[#555555]">
                          / bulan
                        </span>
                      </div>
                      <div className="text-[#555555]">
                        {formatRupiah(room.hargaTahunan)} / tahun
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {room.fasilitas.map((fas) => (
                        <span
                          key={fas}
                          className="text-[11px] font-bold px-2 py-0.5 bg-[#FFF4F1] border border-[#18191F] rounded-lg"
                        >
                          {fas}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 space-y-2">
                  {occupant ? (
                    <div className="p-2.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl text-xs flex items-center justify-between">
                      <div>
                        <span className="text-[#555555] block">Penghuni:</span>
                        <span className="font-black">{occupant.nama}</span>
                      </div>
                      <span className="font-mono uppercase px-2 py-0.5 bg-[#FFF4CC] border border-[#18191F] rounded-full font-bold text-[10px]">
                        {occupant.tipeSewa}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAssignRoomId(room.id);
                        setSubView("add-tenant");
                      }}
                      className="w-full py-2 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn flex items-center justify-center gap-1.5"
                    >
                      <IconUsers size={15} /> Input Penghuni
                    </button>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditRoom(room)}
                      className="flex-1 py-1.5 bg-[#FFF4CC] text-xs font-black brutal-btn"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteRoom(room)}
                      className="flex-1 py-1.5 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      {/* Modal Konfirmasi Hapus Kamar */}
      {confirmDeleteRoom && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-black">Konfirmasi Hapus Kamar</h3>
            <p className="text-sm text-[#333333]">
              Yakin ingin menghapus{" "}
              <span className="font-mono font-black">
                Kamar {confirmDeleteRoom.nomorKamar}
              </span>
              ? Penghuni yang terdaftar di kamar ini juga akan terhapus, namun{" "}
              <strong>riwayat transaksi keuangan tetap aman</strong>.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRoom(null)}
                className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={async () => {
                  await deleteRoom(confirmDeleteRoom.id);
                  setConfirmDeleteRoom(null);
                }}
                className="px-4 py-2 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn disabled:opacity-60"
              >
                {isSyncing ? "Menghapus..." : "Ya, Hapus Kamar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
