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
}

export function BillingView({ searchQuery }: BillingViewProps) {
  const { properties, rooms, tenants, markTenantPaid } = useStore();

  const [filterProp, setFilterProp] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "due" | "safe">("all");
  const [renewTenant, setRenewTenant] = useState<Tenant | null>(null);

  const filteredTenants = tenants.filter((t) => {
    const matchProp = filterProp === "all" || t.propertyId === filterProp;
    const matchSearch =
      t.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.noHp.includes(searchQuery);
    const daysLeft = getDaysUntil(t.jatuhTempoBerikutnya);
    const isDue = daysLeft <= 7;
    const matchStatus =
      filterStatus === "all" ||
      (filterStatus === "due" && isDue) ||
      (filterStatus === "safe" && !isDue);

    return matchProp && matchSearch && matchStatus;
  });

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

      {/* Billing Table */}
      <div className="brutal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFBD12] border-b-2 border-[#18191F] text-xs font-mono uppercase">
                <th className="p-3.5 font-black">Penghuni</th>
                <th className="p-3.5 font-black">Properti & Kamar</th>
                <th className="p-3.5 font-black">Tagihan</th>
                <th className="p-3.5 font-black">Jatuh Tempo</th>
                <th className="p-3.5 font-black">Status</th>
                <th className="p-3.5 font-black text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#18191F] text-sm">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center font-bold">
                    Tidak ada data penagihan.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((tenant) => {
                  const prop = properties.find(
                    (p) => p.id === tenant.propertyId
                  );
                  const room = rooms.find((r) => r.id === tenant.roomId);
                  const tarif = room
                    ? tenant.tipeSewa === "bulanan"
                      ? room.hargaBulanan
                      : room.hargaTahunan
                    : 0;
                  const daysLeft = getDaysUntil(tenant.jatuhTempoBerikutnya);

                  return (
                    <tr key={tenant.id} className="hover:bg-[#FFF4F1]">
                      <td className="p-3.5">
                        <div className="font-black">{tenant.nama}</div>
                        <div className="text-xs font-mono text-[#555555] flex items-center gap-1 mt-0.5">
                          <IconPhone size={12} /> {tenant.noHp}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold">{prop?.nama}</div>
                        <div className="text-xs font-mono">
                          Kamar {room?.nomorKamar} ({tenant.tipeSewa})
                        </div>
                      </td>
                      <td className="p-3.5 font-mono font-black">
                        {formatRupiah(tarif)}
                      </td>
                      <td className="p-3.5 font-mono text-xs font-bold">
                        {formatTanggalIndo(tenant.jatuhTempoBerikutnya)}
                      </td>
                      <td className="p-3.5">
                        {daysLeft < 0 ? (
                          <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-[#F95A2C] text-[#FFFFFF] border border-[#18191F] rounded-full">
                            Terlambat {Math.abs(daysLeft)} hr
                          </span>
                        ) : daysLeft <= 7 ? (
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
                          disabled={daysLeft > 0}
                          onClick={() => setRenewTenant(tenant)}
                          title={
                            daysLeft > 0
                              ? "Belum memasuki tanggal jatuh tempo"
                              : "Tandai lunas & perpanjang"
                          }
                          className={`px-3.5 py-1.5 text-xs font-black brutal-btn inline-flex items-center gap-1.5 ${
                            daysLeft > 0
                              ? "bg-[#E5E5E5] text-[#888888] cursor-not-allowed opacity-70"
                              : "bg-[#18191F] text-[#FFFFFF]"
                          }`}
                        >
                          <IconCheck size={14} />{" "}
                          {daysLeft > 0 ? "Belum Jatuh Tempo" : "Tandai Lunas"}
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

      {renewTenant && (
        <RenewPaymentModal
          tenant={renewTenant}
          room={rooms.find((r) => r.id === renewTenant.roomId)}
          onClose={() => setRenewTenant(null)}
          onConfirm={(months, metode, buktiBayar) => {
            markTenantPaid(renewTenant.id, months, metode, buktiBayar);
            setRenewTenant(null);
          }}
        />
      )}
    </div>
  );
}
