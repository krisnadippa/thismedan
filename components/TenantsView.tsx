"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { formatRupiah, getDaysUntil, Tenant } from "@/lib/types";
import { compressImage } from "@/lib/image";
import { IconCheck, IconChevronLeft, IconPhone, IconUpload } from "./Icons";

interface TenantsViewProps {
  searchQuery: string;
}

export function TenantsView({ searchQuery }: TenantsViewProps) {
  const { properties, rooms, tenants, reports, transactions, updateTenant } =
    useStore();

  const [filterProp, setFilterProp] = useState<string>("all");
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editNama, setEditNama] = useState("");
  const [editHp, setEditHp] = useState("");
  const [editCatatan, setEditCatatan] = useState("");
  const [editFotoKtp, setEditFotoKtp] = useState("");
  const [loadingKtp, setLoadingKtp] = useState(false);

  useEffect(() => {
    if (!selectedTenant || selectedTenant.fotoKtp || !selectedTenant.hasKtp) {
      return;
    }
    let cancelled = false;
    setLoadingKtp(true);
    fetch(`/api/media?type=ktp&id=${encodeURIComponent(selectedTenant.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.data) {
          setSelectedTenant((prev) =>
            prev && prev.id === selectedTenant.id
              ? { ...prev, fotoKtp: json.data }
              : prev
          );
          setEditFotoKtp(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingKtp(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTenant?.id, selectedTenant?.hasKtp, selectedTenant?.fotoKtp]);

  const filteredTenants = tenants
    .filter((t) => {
      const matchesProp = filterProp === "all" || t.propertyId === filterProp;
      const matchesSearch =
        t.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.noHp.includes(searchQuery);
      return matchesProp && matchesSearch;
    })
    .sort((a, b) => {
      const propA = properties.find((p) => p.id === a.propertyId)?.nama ?? "";
      const propB = properties.find((p) => p.id === b.propertyId)?.nama ?? "";
      const propCmp = propA.localeCompare(propB, "id", { sensitivity: "base" });
      if (propCmp !== 0) return propCmp;

      const roomA = rooms.find((r) => r.id === a.roomId)?.nomorKamar ?? "";
      const roomB = rooms.find((r) => r.id === b.roomId)?.nomorKamar ?? "";
      return roomA.localeCompare(roomB, "id", {
        numeric: true,
        sensitivity: "base",
      });
    });

  // FULL PAGE: Detail Penghuni
  if (selectedTenant) {
    const prop = properties.find((p) => p.id === selectedTenant.propertyId);
    const room = rooms.find((r) => r.id === selectedTenant.roomId);
    const tarif = room
      ? selectedTenant.tipeSewa === "bulanan"
        ? room.hargaBulanan
        : room.hargaTahunan
      : 0;
    const daysLeft = getDaysUntil(selectedTenant.jatuhTempoBerikutnya);

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedTenant(null)}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Detail Penghuni
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              Informasi lengkap sewa dan status tagihan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#FFBD12] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-6 space-y-4">
            <div>
              <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 bg-[#FFFFFF] border border-[#18191F] rounded-full">
                {selectedTenant.tipeSewa}
              </span>
              <h2 className="text-2xl font-black mt-3">
                {selectedTenant.nama}
              </h2>
              <p className="text-sm font-mono font-bold flex items-center gap-1.5 mt-1">
                <IconPhone size={14} /> {selectedTenant.noHp}
              </p>
            </div>

            <div className="pt-4 border-t-2 border-[#18191F] space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-bold">Tarif Sewa</span>
                <span className="font-mono font-black">
                  {formatRupiah(tarif)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Status Tagihan</span>
                <span className="font-mono font-black">
                  {daysLeft < 0
                    ? `Terlambat ${Math.abs(daysLeft)} hari`
                    : daysLeft === 0
                    ? "Jatuh tempo hari ini"
                    : `${daysLeft} hari lagi`}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 brutal-card p-6 space-y-4">
            <h3 className="text-lg font-black pb-2 border-b-2 border-[#18191F]">
              Informasi Kamar & Sewa
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                <span className="text-xs text-[#555555] block">Properti</span>
                <span className="font-black">{prop?.nama}</span>
              </div>
              <div className="p-3 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                <span className="text-xs text-[#555555] block">Kamar</span>
                <span className="font-black font-mono">
                  {room?.nomorKamar}
                </span>
              </div>
              <div className="p-3 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                <span className="text-xs text-[#555555] block">
                  Tanggal Masuk
                </span>
                <span className="font-black font-mono">
                  {selectedTenant.tanggalMasuk}
                </span>
              </div>
              <div className="p-3 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                <span className="text-xs text-[#555555] block">
                  Jatuh Tempo Berikutnya
                </span>
                <span className="font-black font-mono">
                  {selectedTenant.jatuhTempoBerikutnya}
                </span>
              </div>
            </div>

            {selectedTenant.catatan && (
              <div className="p-3.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl text-sm">
                <span className="text-xs font-bold uppercase block mb-1">
                  Catatan
                </span>
                <span>{selectedTenant.catatan}</span>
              </div>
            )}

            {(selectedTenant.fotoKtp || selectedTenant.hasKtp) && !isEditing && (
              <div className="p-3.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl space-y-2">
                <span className="text-xs font-bold uppercase block">
                  Foto KTP Penghuni
                </span>
                {loadingKtp && !selectedTenant.fotoKtp ? (
                  <div className="py-6 text-center text-xs font-bold text-[#555555]">
                    Memuat foto KTP...
                  </div>
                ) : selectedTenant.fotoKtp ? (
                  <img
                    src={selectedTenant.fotoKtp}
                    alt={`KTP ${selectedTenant.nama}`}
                    className="w-full max-h-56 object-contain rounded-xl border-2 border-[#18191F] bg-[#FFFFFF]"
                  />
                ) : null}
              </div>
            )}

            {isEditing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateTenant(selectedTenant.id, {
                    nama: editNama.trim() || selectedTenant.nama,
                    noHp: editHp.trim() || selectedTenant.noHp,
                    catatan: editCatatan.trim(),
                    fotoKtp: editFotoKtp,
                  });
                  setSelectedTenant({
                    ...selectedTenant,
                    nama: editNama.trim() || selectedTenant.nama,
                    noHp: editHp.trim() || selectedTenant.noHp,
                    catatan: editCatatan.trim(),
                    fotoKtp: editFotoKtp,
                  });
                  setIsEditing(false);
                }}
                className="p-4 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl space-y-3"
              >
                <h4 className="text-sm font-black uppercase">
                  Edit Data &amp; Foto KTP
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Nama</label>
                    <input
                      type="text"
                      required
                      value={editNama}
                      onChange={(e) => setEditNama(e.target.value)}
                      className="w-full px-3 py-2 text-xs brutal-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      No. HP / WA
                    </label>
                    <input
                      type="text"
                      required
                      value={editHp}
                      onChange={(e) => setEditHp(e.target.value)}
                      className="w-full px-3 py-2 text-xs brutal-input font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Catatan</label>
                  <input
                    type="text"
                    value={editCatatan}
                    onChange={(e) => setEditCatatan(e.target.value)}
                    className="w-full px-3 py-2 text-xs brutal-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Foto KTP
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2.5 bg-[#FFFFFF] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
                    <IconUpload size={15} />
                    <span>
                      {editFotoKtp
                        ? "Foto KTP siap (klik untuk ganti)"
                        : "Upload foto KTP"}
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
                          setEditFotoKtp(compressed);
                        } catch {
                          // Abaikan
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#00C6AE] text-xs font-black brutal-btn"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
                <button
                  type="button"
                  onClick={() => {
                    setEditNama(selectedTenant.nama);
                    setEditHp(selectedTenant.noHp);
                    setEditCatatan(selectedTenant.catatan || "");
                    setEditFotoKtp(selectedTenant.fotoKtp || "");
                    setIsEditing(true);
                  }}
                  className="px-5 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn"
                >
                  Edit Penghuni / Upload KTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setSelectedTenant(null);
                  }}
                  className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-black brutal-btn"
                >
                  Tutup Detail
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Riwayat Pembayaran & Riwayat Laporan */}
        {(() => {
          const tenantPayments = transactions.filter(
            (tx) =>
              tx.tipe === "pemasukan" &&
              tx.deskripsi
                .toLowerCase()
                .includes(selectedTenant.nama.toLowerCase())
          );
          const tenantReports = reports.filter(
            (rep) =>
              rep.namaPenghuni.toLowerCase() ===
                selectedTenant.nama.toLowerCase() ||
              rep.roomId === selectedTenant.roomId
          );

          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Riwayat Pembayaran */}
              <div className="brutal-card p-6 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b-2 border-[#18191F]">
                  <h3 className="text-lg font-black">Riwayat Pembayaran</h3>
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full">
                    {tenantPayments.length} Transaksi
                  </span>
                </div>
                {tenantPayments.length === 0 ? (
                  <div className="py-8 text-center border-2 border-dashed border-[#18191F] rounded-xl bg-[#FFF4F1]">
                    <p className="text-xs font-bold text-[#555555]">
                      Belum ada riwayat pembayaran.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {tenantPayments.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-3 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold">
                            {tx.deskripsi}
                          </div>
                          <div className="text-[11px] font-mono text-[#555555]">
                            {tx.tanggal}
                          </div>
                        </div>
                        <span className="font-mono font-black text-xs shrink-0">
                          {formatRupiah(tx.jumlah)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Riwayat Laporan */}
              <div className="brutal-card p-6 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b-2 border-[#18191F]">
                  <h3 className="text-lg font-black">Riwayat Laporan</h3>
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#FFF4CC] border border-[#18191F] rounded-full">
                    {tenantReports.length} Laporan
                  </span>
                </div>
                {tenantReports.length === 0 ? (
                  <div className="py-8 text-center border-2 border-dashed border-[#18191F] rounded-xl bg-[#FFF4F1]">
                    <p className="text-xs font-bold text-[#555555]">
                      Belum ada riwayat laporan.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {tenantReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="p-3 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-black">{rep.judul}</div>
                          <div className="text-[11px] font-mono text-[#555555]">
                            {rep.kategori} — {rep.tanggal}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 border border-[#18191F] rounded-full shrink-0 ${
                            rep.status === "Baru"
                              ? "bg-[#FFBD12]"
                              : rep.status === "Diproses"
                              ? "bg-[#F95A2C] text-[#FFFFFF]"
                              : "bg-[#00C6AE]"
                          }`}
                        >
                          {rep.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Manajemen Penghuni
          </h1>
          <p className="text-sm text-[#444444]">
            Daftar penghuni aktif, detail sewa, dan pengingat bayar bulanan otomatis.
          </p>
        </div>

        <select
          value={filterProp}
          onChange={(e) => setFilterProp(e.target.value)}
          className="px-3 py-2 text-xs font-bold brutal-input self-start sm:self-auto"
        >
          <option value="all">Semua Properti</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile Card List (Tanpa scroll horizontal) */}
      <div className="md:hidden space-y-3.5">
        {filteredTenants.length === 0 ? (
          <div className="brutal-card p-8 text-center font-bold">
            Tidak ada penghuni ditemukan.
          </div>
        ) : (
          filteredTenants.map((tenant) => {
            const prop = properties.find((p) => p.id === tenant.propertyId);
            const room = rooms.find((r) => r.id === tenant.roomId);
            const daysLeft = getDaysUntil(tenant.jatuhTempoBerikutnya);
            const isDue = tenant.tipeSewa === "bulanan" && daysLeft <= 7;

            return (
              <div key={tenant.id} className="brutal-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2 pb-2 border-b-2 border-[#18191F]">
                  <div>
                    <div className="font-black text-base">{tenant.nama}</div>
                    <div className="text-xs font-mono text-[#555555] flex items-center gap-1 mt-0.5">
                      <IconPhone size={12} /> {tenant.noHp}
                    </div>
                  </div>
                  {daysLeft < 0 ? (
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 bg-[#F95A2C] text-[#FFFFFF] border border-[#18191F] rounded-full whitespace-nowrap">
                      Terlambat {Math.abs(daysLeft)} hr
                    </span>
                  ) : isDue ? (
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 bg-[#FFBD12] border border-[#18191F] rounded-full whitespace-nowrap">
                      {daysLeft === 0 ? "Hari ini" : `H-${daysLeft}`}
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full whitespace-nowrap">
                      Aman
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[#555555] block">Properti &amp; Kamar</span>
                    <span className="font-bold">
                      {prop?.nama} ({room?.nomorKamar})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#555555] block">Jatuh Tempo</span>
                    <span className="font-mono font-bold">
                      {tenant.jatuhTempoBerikutnya}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTenant(tenant)}
                  className="w-full py-2 bg-[#FFFFFF] text-xs font-black brutal-btn"
                >
                  Lihat Detail
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Tenants Table */}
      <div className="hidden md:block brutal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#00C6AE] border-b-2 border-[#18191F] text-xs font-mono uppercase">
                <th className="p-3.5 font-black">Penghuni</th>
                <th className="p-3.5 font-black">Properti & Kamar</th>
                <th className="p-3.5 font-black">Tipe Sewa</th>
                <th className="p-3.5 font-black">Jatuh Tempo</th>
                <th className="p-3.5 font-black">Status Tagihan</th>
                <th className="p-3.5 font-black text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#18191F] text-sm">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center font-bold">
                    Tidak ada penghuni ditemukan.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((tenant) => {
                  const prop = properties.find(
                    (p) => p.id === tenant.propertyId
                  );
                  const room = rooms.find((r) => r.id === tenant.roomId);
                  const daysLeft = getDaysUntil(tenant.jatuhTempoBerikutnya);
                  const isDue = tenant.tipeSewa === "bulanan" && daysLeft <= 7;

                  return (
                    <tr
                      key={tenant.id}
                      className="hover:bg-[#FFF4F1] transition-colors"
                    >
                      <td className="p-3.5">
                        <div className="font-black">{tenant.nama}</div>
                        <div className="text-xs font-mono text-[#555555] flex items-center gap-1 mt-0.5">
                          <IconPhone size={12} /> {tenant.noHp}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold">{prop?.nama}</div>
                        <div className="text-xs font-mono">
                          Kamar {room?.nomorKamar}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 bg-[#FFF4CC] border border-[#18191F] rounded-full">
                          {tenant.tipeSewa}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-xs font-bold">
                        {tenant.jatuhTempoBerikutnya}
                      </td>
                      <td className="p-3.5">
                        {daysLeft < 0 ? (
                          <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#F95A2C] text-[#FFFFFF] border border-[#18191F] rounded-full">
                            Terlambat {Math.abs(daysLeft)} hr
                          </span>
                        ) : isDue ? (
                          <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#FFBD12] border border-[#18191F] rounded-full">
                            {daysLeft === 0 ? "Hari ini" : `H-${daysLeft}`}
                          </span>
                        ) : (
                          <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full">
                            Aman
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTenant(tenant)}
                          className="px-3.5 py-1.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
