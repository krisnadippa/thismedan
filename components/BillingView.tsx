"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import {
  formatRupiah,
  formatTanggalIndo,
  getDaysUntil,
  Tenant,
} from "@/lib/types";
import { IconCheck, IconPhone } from "./Icons";
import { RenewPaymentModal } from "./RenewPaymentModal";

interface BillingViewProps {
  searchQuery: string;
  initialFilterStatus?: "all" | "due" | "safe";
}

function buildReminderWaUrl(
  phone: string,
  tenantName: string,
  propName: string,
  propAlamat: string,
  adminName: string,
  adminPhone: string,
  roomId: string,
  roomNomor: string,
  tarif: number,
  dueDate: string,
  reminderIdx: number
): string {
  const digits = (phone || "").replace(/\D/g, "");
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
    ? digits
    : `62${digits}`;
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://kostkostanmedan.com";
  const laporUrl = `${origin}/lapor/${roomId}`;
  const msg =
    `Yth. *${tenantName}*,\n\n` +
    `Berikut kami sampaikan *Pengingat Pembayaran Sewa (Tahap ${
      reminderIdx + 1
    })* untuk hunian Anda:\n\n` +
    `----------------------------\n` +
    `*Properti:* ${propName}\n` +
    `*Alamat:* ${propAlamat}\n` +
    `*Kamar:* ${roomNomor}\n` +
    `*Jatuh Tempo:* ${dueDate}\n` +
    `*Total Tagihan:* ${formatRupiah(tarif)}\n` +
    `----------------------------\n\n` +
    `Mohon melakukan pembayaran dan kirimkan bukti transfer kepada admin:\n` +
    `*Admin:* ${adminName} (${adminPhone})\n\n` +
    `Jika sudah melakukan pembayaran, Anda dapat mengupload bukti bayar melalui link berikut. Apabila terdapat kendala pada kamar atau fasilitas bersama, silakan sampaikan juga melalui link resmi ini:\n` +
    `${laporUrl}\n\n` +
    `Terima kasih atas perhatiannya.\n` +
    `Salam hangat,\n` +
    `*Manajemen ${propName}*`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
}

export function BillingView({
  searchQuery,
  initialFilterStatus = "all",
}: BillingViewProps) {
  const {
    properties,
    rooms,
    tenants,
    reports,
    markTenantPaid,
    updateReportStatus,
    billingSettings,
  } = useStore();

  const reminderDays = billingSettings?.reminderDays ?? [1, 5, 10];
  const todayDate = new Date().getDate();

  const [filterProp, setFilterProp] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "due" | "safe">(
    initialFilterStatus
  );
  const [sortBy, setSortBy] = useState<"room" | "due" | "newest" | "oldest">("room");
  const [renewTenant, setRenewTenant] = useState<Tenant | null>(null);
  const [previewProof, setPreviewProof] = useState<{
    nama: string;
    kamar: string;
    gambar: string;
    catatan: string;
  } | null>(null);

  // Kelompokkan penagihan per kamar (bukan per penghuni)
  const roomBillingList = rooms
    .map((room) => {
      const occupants = tenants.filter((t) => t.roomId === room.id);
      if (occupants.length === 0) return null;
      return {
        room,
        primary: occupants[0],
        occupants,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .filter((item) => {
      const matchProp =
        filterProp === "all" || item.room.propertyId === filterProp;
      const matchSearch =
        item.room.nomorKamar
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        item.occupants.some(
          (t) =>
            t.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.noHp.includes(searchQuery)
        );
      const daysLeft = getDaysUntil(item.primary.jatuhTempoBerikutnya);
      const isDue = daysLeft <= 7;
      const matchStatus =
        filterStatus === "all" ||
        (filterStatus === "due" && isDue) ||
        (filterStatus === "safe" && !isDue);

      return matchProp && matchSearch && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === "room") {
        return a.room.nomorKamar.localeCompare(b.room.nomorKamar, "id", {
          numeric: true,
          sensitivity: "base",
        });
      }
      if (sortBy === "newest") return b.primary.id.localeCompare(a.primary.id);
      if (sortBy === "oldest") return a.primary.id.localeCompare(b.primary.id);
      return a.primary.jatuhTempoBerikutnya.localeCompare(
        b.primary.jatuhTempoBerikutnya
      );
    });

  const groupedBilling = properties
    .map((prop) => ({
      prop,
      items: roomBillingList.filter((item) => item.room.propertyId === prop.id),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Penagihan Sewa</h1>
          <p className="text-sm text-[#444444]">
            Daftar penghuni beserta status penagihan bulanan dan tahunan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "room" | "due" | "newest" | "oldest")
            }
            className="px-3 py-2 text-xs font-bold brutal-input"
          >
            <option value="room">Urut Nomor Kamar</option>
            <option value="due">Jatuh Tempo Terdekat</option>
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
          </select>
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
        </div>
      </div>

      {/* Ringkasan Penagihan & Jadwal 3x Pengingat */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFBD12] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-5">
          <span className="text-xs font-mono font-bold uppercase">
            Total Kamar Aktif
          </span>
          <div className="text-3xl font-black font-mono mt-2">
            {roomBillingList.length}
          </div>
          <p className="text-xs font-bold mt-1">Kamar berpenghuni</p>
        </div>

        <div className="bg-[#F95A2C] text-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-5">
          <span className="text-xs font-mono font-bold uppercase">
            Perlu Ditagih / Terlambat
          </span>
          <div className="text-3xl font-black font-mono mt-2">
            {
              roomBillingList.filter(
                (i) => getDaysUntil(i.primary.jatuhTempoBerikutnya) <= 7
              ).length
            }
          </div>
          <p className="text-xs font-bold mt-1 opacity-90">
            Menunggu pelunasan
          </p>
        </div>

        <div className="bg-[#00C6AE] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] p-5 flex flex-col justify-between">
          <span className="text-xs font-mono font-bold uppercase">
            Jadwal 3x Pengingat Wablas
          </span>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {reminderDays.map((day, idx) => (
              <span
                key={`${day}-${idx}`}
                className="px-2.5 py-1 bg-[#FFFFFF] border-2 border-[#18191F] rounded-lg text-xs font-mono font-black"
              >
                #{idx + 1}: Tgl {day}
              </span>
            ))}
          </div>
          <p className="text-xs font-bold mt-2">Otomatis jam 08:00 WIB</p>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: "Semua" },
            { id: "due", label: "Perlu Ditagih / Terlambat" },
            { id: "safe", label: "Aman" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-bold border-2 border-[#18191F] rounded-xl ${
              filterStatus === tab.id
                ? "bg-[#18191F] text-[#FFFFFF]"
                : "bg-[#FFFFFF] text-[#18191F]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mobile Card List (Rapi tanpa scroll horizontal) */}
      <div className="md:hidden space-y-4">
        {roomBillingList.length === 0 ? (
          <div className="brutal-card p-8 text-center font-bold">
            Tidak ada data penagihan.
          </div>
        ) : (
          roomBillingList.map(({ room, primary, occupants }) => {
            const prop = properties.find((p) => p.id === room.propertyId);
            const tarif =
              primary.tipeSewa === "bulanan"
                ? room.hargaBulanan
                : room.hargaTahunan;
            const daysLeft = getDaysUntil(primary.jatuhTempoBerikutnya);

            return (
              <div key={room.id} className="brutal-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b-2 border-[#18191F]">
                  <div>
                    <div className="font-mono font-black text-sm">
                      Kamar {room.nomorKamar} ({primary.tipeSewa})
                    </div>
                    <div className="text-xs font-bold text-[#555555]">
                      {prop?.nama}
                    </div>
                  </div>
                  {daysLeft < 0 ? (
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 bg-[#F95A2C] text-[#FFFFFF] border border-[#18191F] rounded-full whitespace-nowrap">
                      Terlambat {Math.abs(daysLeft)} hr
                    </span>
                  ) : daysLeft <= 7 ? (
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
                    <span className="text-[#555555] block">Penghuni</span>
                    <span className="font-black">
                      {occupants.map((o) => o.nama).join(", ")}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#555555] block">Tagihan</span>
                    <span className="font-mono font-black">
                      {formatRupiah(tarif)}
                    </span>
                  </div>
                </div>

                <div className="text-xs font-mono font-bold text-[#555555]">
                  Jatuh Tempo: {formatTanggalIndo(primary.jatuhTempoBerikutnya)}
                </div>

                {daysLeft <= 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {reminderDays.map((day, idx) => {
                      const canClick = todayDate <= day;
                      const waUrl = buildReminderWaUrl(
                        primary.noHp,
                        primary.nama,
                        prop?.nama ?? "Kost",
                        prop?.alamat ?? "-",
                        prop?.namaAdmin ?? "Admin",
                        prop?.nomorAdmin ?? "-",
                        room.id,
                        room.nomorKamar,
                        tarif,
                        formatTanggalIndo(primary.jatuhTempoBerikutnya),
                        idx
                      );
                      return canClick ? (
                        <a
                          key={`${room.id}-mob-${idx}`}
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] font-mono font-black px-2.5 py-1 border border-[#18191F] rounded bg-[#00C6AE] text-[#18191F] hover:bg-[#FFBD12] transition-colors whitespace-nowrap"
                        >
                          Kirim WA Tgl {day}
                        </a>
                      ) : (
                        <span
                          key={`${room.id}-mob-${idx}`}
                          className="text-[10px] font-mono font-bold px-2.5 py-1 border border-[#18191F] rounded bg-[#E5E5E5] text-[#888888] cursor-not-allowed whitespace-nowrap"
                        >
                          Lewat Tgl {day}
                        </span>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  disabled={daysLeft > 0}
                  onClick={() => setRenewTenant(primary)}
                  className={`w-full py-2.5 text-xs font-black brutal-btn flex items-center justify-center gap-1.5 ${
                    daysLeft > 0
                      ? "bg-[#E5E5E5] text-[#888888] cursor-not-allowed opacity-70"
                      : "bg-[#18191F] text-[#FFFFFF]"
                  }`}
                >
                  <IconCheck size={14} />{" "}
                  {daysLeft > 0 ? "Belum Jatuh Tempo" : "Tandai Lunas"}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Billing Table */}
      <div className="hidden md:block brutal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFBD12] border-b-2 border-[#18191F] text-xs font-mono uppercase">
                <th className="p-3.5 font-black">Kamar &amp; Properti</th>
                <th className="p-3.5 font-black">Penghuni</th>
                <th className="p-3.5 font-black">Tagihan</th>
                <th className="p-3.5 font-black">Jatuh Tempo</th>
                <th className="p-3.5 font-black">Status</th>
                <th className="p-3.5 font-black text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#18191F] text-sm">
              {roomBillingList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center font-bold">
                    Tidak ada data penagihan.
                  </td>
                </tr>
              ) : (
                groupedBilling.map(({ prop, items }) => (
                  <React.Fragment key={prop.id}>
                    <tr className="bg-[#FFF4CC] border-y-2 border-[#18191F]">
                      <td colSpan={6} className="px-3.5 py-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase tracking-wider">
                            {prop.nama}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-[#555555]">
                            {items.length} kamar
                          </span>
                        </div>
                      </td>
                    </tr>
                    {items.map(({ room, primary, occupants }) => {
                  const tarif =
                    primary.tipeSewa === "bulanan"
                      ? room.hargaBulanan
                      : room.hargaTahunan;
                  const daysLeft = getDaysUntil(primary.jatuhTempoBerikutnya);

                  return (
                    <tr key={room.id} className="hover:bg-[#FFF4F1]">
                      <td className="p-3.5">
                        <div className="font-mono font-black">
                          Kamar {room.nomorKamar} ({primary.tipeSewa})
                        </div>
                        <div className="text-xs font-bold text-[#555555]">
                          {prop?.nama}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-black">
                          {occupants.map((o) => o.nama).join(", ")}
                        </div>
                        <div className="text-xs font-mono text-[#555555] flex items-center gap-1 mt-0.5">
                          <IconPhone size={12} /> {primary.noHp}
                        </div>
                      </td>
                      <td className="p-3.5 font-mono font-black">
                        {formatRupiah(tarif)}
                      </td>
                      <td className="p-3.5 font-mono text-xs font-bold whitespace-nowrap">
                        {formatTanggalIndo(primary.jatuhTempoBerikutnya)}
                      </td>
                      <td className="p-3.5 min-w-[240px]">
                        <div className="flex flex-col items-start gap-1.5">
                          {daysLeft < 0 ? (
                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#F95A2C] text-[#FFFFFF] border border-[#18191F] rounded-full whitespace-nowrap">
                              Terlambat {Math.abs(daysLeft)} hr
                            </span>
                          ) : daysLeft <= 7 ? (
                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#FFBD12] border border-[#18191F] rounded-full whitespace-nowrap">
                              {daysLeft === 0 ? "Hari ini" : `H-${daysLeft}`}
                            </span>
                          ) : (
                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full whitespace-nowrap">
                              Aman
                            </span>
                          )}
                          {daysLeft <= 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {reminderDays.map((day, idx) => {
                                const canClick = todayDate <= day;
                                const waUrl = buildReminderWaUrl(
                                  primary.noHp,
                                  primary.nama,
                                  prop?.nama ?? "Kost",
                                  prop?.alamat ?? "-",
                                  prop?.namaAdmin ?? "Admin",
                                  prop?.nomorAdmin ?? "-",
                                  room.id,
                                  room.nomorKamar,
                                  tarif,
                                  formatTanggalIndo(
                                    primary.jatuhTempoBerikutnya
                                  ),
                                  idx
                                );
                                return canClick ? (
                                  <a
                                    key={`${room.id}-rem-${idx}`}
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] font-mono font-black px-2 py-0.5 border border-[#18191F] rounded bg-[#00C6AE] text-[#18191F] hover:bg-[#FFBD12] transition-colors whitespace-nowrap"
                                  >
                                    Kirim WA Tgl {day}
                                  </a>
                                ) : (
                                  <span
                                    key={`${room.id}-rem-${idx}`}
                                    className="text-[10px] font-mono font-bold px-2 py-0.5 border border-[#18191F] rounded bg-[#E5E5E5] text-[#888888] cursor-not-allowed whitespace-nowrap"
                                  >
                                    Lewat Tgl {day}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {(() => {
                            const proofReport = reports.find(
                              (r) =>
                                r.roomId === room.id &&
                                r.kategori.includes("Pembayaran Sewa") &&
                                r.status !== "Selesai" &&
                                r.gambar
                            );
                            if (!proofReport?.gambar) return null;
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewProof({
                                    nama: primary.nama,
                                    kamar: room.nomorKamar,
                                    gambar: proofReport.gambar!,
                                    catatan: proofReport.deskripsi,
                                  })
                                }
                                className="px-3 py-1.5 bg-[#00C6AE] text-[#FFFFFF] text-xs font-black brutal-btn"
                              >
                                Lihat Bukti
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            disabled={daysLeft > 0}
                            onClick={() => setRenewTenant(primary)}
                            title={
                              daysLeft > 0
                                ? "Belum memasuki tanggal jatuh tempo"
                                : "Tandai lunas & perpanjang"
                            }
                            className={`px-3.5 py-1.5 text-xs font-black brutal-btn inline-flex items-center gap-1.5 whitespace-nowrap ${
                              daysLeft > 0
                                ? "bg-[#E5E5E5] text-[#888888] cursor-not-allowed opacity-70"
                                : "bg-[#18191F] text-[#FFFFFF]"
                            }`}
                          >
                            <IconCheck size={14} />{" "}
                            {daysLeft > 0 ? "Belum Jatuh Tempo" : "Tandai Lunas"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {renewTenant && (() => {
        const pendingProof = reports.find(
          (r) =>
            r.roomId === renewTenant.roomId &&
            r.kategori.includes("Pembayaran Sewa") &&
            r.status !== "Selesai"
        );
        return (
          <RenewPaymentModal
            tenant={renewTenant}
            roomTenants={tenants.filter(
              (t) => t.roomId === renewTenant.roomId
            )}
            room={rooms.find((r) => r.id === renewTenant.roomId)}
            initialBuktiBayar={pendingProof?.gambar}
            onClose={() => setRenewTenant(null)}
            onConfirm={(
              months,
              metode,
              tanggalBayar,
              buktiBayar,
              customAmount,
              isPartial
            ) => {
              markTenantPaid(
                renewTenant.id,
                months,
                metode,
                tanggalBayar,
                buktiBayar,
                customAmount,
                isPartial
              );
              if (pendingProof) {
                updateReportStatus(pendingProof.id, "Selesai");
              }
              setRenewTenant(null);
            }}
          />
        );
      })()}

      {previewProof && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-lg p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black">
                  Bukti Bayar — Kamar {previewProof.kamar}
                </h3>
                <p className="text-xs text-[#555555] font-semibold">
                  Penghuni: {previewProof.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="px-3 py-1.5 bg-[#FFFFFF] text-xs font-black brutal-btn"
              >
                Tutup
              </button>
            </div>
            {previewProof.catatan && (
              <div className="p-3 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl text-xs font-bold">
                {previewProof.catatan}
              </div>
            )}
            <div className="border-2 border-[#18191F] rounded-xl overflow-hidden bg-[#FFFFFF]">
              <img
                src={previewProof.gambar}
                alt="Bukti Pembayaran Penghuni"
                className="w-full max-h-[65vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
