"use client";

import React, { useState } from "react";
import { formatRupiah, PaymentMethod, Room, Tenant } from "@/lib/types";
import { compressImage } from "@/lib/image";
import { IconCheck, IconUpload, IconX } from "./Icons";
import { BrutalCalendar } from "./BrutalCalendar";

interface RenewPaymentModalProps {
  tenant: Tenant;
  roomTenants?: Tenant[];
  room?: Room;
  initialBuktiBayar?: string;
  onClose: () => void;
  onConfirm: (
    months: number,
    metodePembayaran: PaymentMethod,
    tanggalBayar: string,
    buktiBayar?: string,
    customAmount?: number,
    isPartial?: boolean
  ) => void;
}

export function RenewPaymentModal({
  tenant,
  roomTenants,
  room,
  initialBuktiBayar,
  onClose,
  onConfirm,
}: RenewPaymentModalProps) {
  const activeTenants =
    roomTenants && roomTenants.length > 0 ? roomTenants : [tenant];
  const [months, setMonths] = useState<number>(1);
  const [metode, setMetode] = useState<PaymentMethod>("Cash");
  const [tanggalBayar, setTanggalBayar] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [buktiMap, setBuktiMap] = useState<Record<string, string>>(() =>
    initialBuktiBayar ? { [activeTenants[0].id]: initialBuktiBayar } : {}
  );

  const unitPrice = room
    ? tenant.tipeSewa === "bulanan"
      ? room.hargaBulanan
      : room.hargaTahunan
    : 0;
  const totalAmount = unitPrice * Math.max(1, months);
  const [customAmount, setCustomAmount] = useState<number>(totalAmount);
  const [isPartial, setIsPartial] = useState<boolean>(false);

  const handleUpload = async (
    tenantId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 800, 0.72);
      setBuktiMap((prev) => ({ ...prev, [tenantId]: compressed }));
    } catch {
      // Abaikan jika gagal
    }
  };

  const buildBuktiPayload = (): string | undefined => {
    const entries = activeTenants
      .filter((t) => Boolean(buktiMap[t.id]))
      .map((t) => ({ label: t.nama, image: buktiMap[t.id] }));
    if (entries.length === 0) return undefined;
    if (activeTenants.length === 1) return entries[0].image;
    return JSON.stringify(entries);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b-2 border-[#18191F]">
          <h3 className="text-lg font-black">Konfirmasi Perpanjangan Sewa</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-lg"
          >
            <IconX size={16} />
          </button>
        </div>

        <div className="p-3.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl text-xs space-y-1">
          <div className="font-black text-sm">{tenant.nama}</div>
          <div className="font-mono">
            Kamar {room?.nomorKamar ?? "-"} • Jatuh tempo:{" "}
            {tenant.jatuhTempoBerikutnya}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase mb-1.5">
            Durasi Perpanjangan ({tenant.tipeSewa === "bulanan" ? "Bulan" : "Tahun"})
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={60}
              value={months}
              onChange={(e) => {
                const m = Math.max(1, Number(e.target.value) || 1);
                const nextTotal = unitPrice * m;
                setMonths(m);
                setCustomAmount(nextTotal);
                setIsPartial(false);
              }}
              className="w-24 px-3 py-2 text-sm font-mono font-black brutal-input text-center"
            />
            <span className="text-xs font-mono font-bold">
              {tenant.tipeSewa === "bulanan" ? "Bulan" : "Tahun"}
            </span>
          </div>
        </div>

        <div className="p-3 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold uppercase">
              Jumlah Bayar (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={customAmount ? customAmount.toLocaleString("id-ID") : ""}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "");
                const val = raw ? Number(raw) : 0;
                setCustomAmount(val);
                setIsPartial(val < totalAmount);
              }}
              className="w-40 px-3 py-1.5 text-sm font-mono font-black brutal-input text-right bg-[#FFF4F1]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsPartial(false)}
              className={`py-2 px-2 text-[11px] font-black border-2 border-[#18191F] rounded-xl ${
                !isPartial ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
              }`}
            >
              Lunas &amp; Perpanjang
            </button>
            <button
              type="button"
              onClick={() => setIsPartial(true)}
              className={`py-2 px-2 text-[11px] font-black border-2 border-[#18191F] rounded-xl ${
                isPartial ? "bg-[#FFBD12]" : "bg-[#FFFFFF]"
              }`}
            >
              Cicilan (Belum Lunas)
            </button>
          </div>
          {isPartial && (
            <p className="text-[11px] font-bold text-[#D9381E]">
              Jatuh tempo tidak berubah (tetap nunggak) sampai pelunasan berikutnya.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase mb-1.5">
            Tanggal Bayar
          </label>
          <BrutalCalendar value={tanggalBayar} onChange={setTanggalBayar} />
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
                onClick={() => setMetode(m)}
                className={`py-2 text-xs font-black border-2 border-[#18191F] rounded-xl ${
                  metode === m ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
          {activeTenants.map((t) => {
            const img = buktiMap[t.id];
            return (
              <div key={t.id}>
                <label className="block text-xs font-bold uppercase mb-1.5">
                  {activeTenants.length > 1
                    ? `Upload Bukti Bayar — ${t.nama} (Opsional)`
                    : "Upload Bukti Bayar (Opsional)"}
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 bg-[#FFFFFF] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
                  <IconUpload size={16} />
                  <span>
                    {img
                      ? "Bukti bayar terlampir (klik untuk ganti)"
                      : "Pilih foto / screenshot bukti bayar"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(t.id, e)}
                  />
                </label>
                {img && (
                  <img
                    src={img}
                    alt={`Bukti Bayar ${t.nama}`}
                    className="mt-2 h-24 w-full object-cover rounded-xl border-2 border-[#18191F]"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirm(
                months,
                metode,
                tanggalBayar,
                buildBuktiPayload(),
                customAmount,
                isPartial
              )
            }
            className="px-4 py-2 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconCheck size={14} />{" "}
            {isPartial ? "Catat Cicilan (Belum Lunas)" : "Lanjut & Tandai Lunas"}
          </button>
        </div>
      </div>
    </div>
  );
}
