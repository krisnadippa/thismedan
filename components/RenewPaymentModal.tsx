"use client";

import React, { useState } from "react";
import { formatRupiah, PaymentMethod, Room, Tenant } from "@/lib/types";
import { compressImage } from "@/lib/image";
import { IconCheck, IconUpload, IconX } from "./Icons";
import { BrutalCalendar } from "./BrutalCalendar";

interface RenewPaymentModalProps {
  tenant: Tenant;
  room?: Room;
  onClose: () => void;
  onConfirm: (
    months: number,
    metodePembayaran: PaymentMethod,
    tanggalBayar: string,
    buktiBayar?: string
  ) => void;
}

export function RenewPaymentModal({
  tenant,
  room,
  onClose,
  onConfirm,
}: RenewPaymentModalProps) {
  const [months, setMonths] = useState<number>(1);
  const [metode, setMetode] = useState<PaymentMethod>("Cash");
  const [tanggalBayar, setTanggalBayar] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [buktiBayar, setBuktiBayar] = useState<string>("");

  const unitPrice = room
    ? tenant.tipeSewa === "bulanan"
      ? room.hargaBulanan
      : room.hargaTahunan
    : 0;
  const totalAmount = unitPrice * Math.max(1, months);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 800, 0.72);
      setBuktiBayar(compressed);
    } catch {
      // Abaikan jika gagal
    }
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
              onChange={(e) => setMonths(Math.max(1, Number(e.target.value) || 1))}
              className="w-24 px-3 py-2 text-sm font-mono font-black brutal-input text-center"
            />
            <span className="text-xs font-mono font-bold">
              {tenant.tipeSewa === "bulanan" ? "Bulan" : "Tahun"}
            </span>
          </div>
        </div>

        <div className="p-3 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl flex items-center justify-between">
          <span className="text-xs font-bold uppercase">Total Bayar</span>
          <span className="font-mono font-black text-base">
            {formatRupiah(totalAmount)}
          </span>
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

        <div>
          <label className="block text-xs font-bold uppercase mb-1.5">
            Upload Bukti Bayar (Opsional)
          </label>
          <label className="flex items-center gap-2.5 px-3.5 py-3 bg-[#FFFFFF] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
            <IconUpload size={16} />
            <span>
              {buktiBayar
                ? "Bukti bayar terlampir (klik untuk ganti)"
                : "Pilih foto / screenshot bukti bayar"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
            />
          </label>
          {buktiBayar && (
            <img
              src={buktiBayar}
              alt="Bukti Bayar"
              className="mt-2.5 h-28 w-full object-cover rounded-xl border-2 border-[#18191F]"
            />
          )}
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
              onConfirm(months, metode, tanggalBayar, buktiBayar || undefined)
            }
            className="px-4 py-2 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconCheck size={14} /> Lanjut & Tandai Lunas
          </button>
        </div>
      </div>
    </div>
  );
}
