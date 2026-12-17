"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { IconCheck } from "./Icons";

export function SettingsView() {
  const { billingSettings, updateBillingSettings } = useStore();

  const [dueDay, setDueDay] = useState<number>(billingSettings?.dueDay ?? 1);
  const [rem1, setRem1] = useState<number>(
    billingSettings?.reminderDays?.[0] ?? 1
  );
  const [rem2, setRem2] = useState<number>(
    billingSettings?.reminderDays?.[1] ?? 5
  );
  const [rem3, setRem3] = useState<number>(
    billingSettings?.reminderDays?.[2] ?? 10
  );
  const [tataTertib, setTataTertib] = useState<string>(
    billingSettings?.tataTertib ?? ""
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (billingSettings) {
      setDueDay(billingSettings.dueDay ?? 1);
      setRem1(billingSettings.reminderDays?.[0] ?? 1);
      setRem2(billingSettings.reminderDays?.[1] ?? 5);
      setRem3(billingSettings.reminderDays?.[2] ?? 10);
      setTataTertib(billingSettings.tataTertib ?? "");
    }
  }, [billingSettings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDue = Math.min(28, Math.max(1, Number(dueDay) || 1));
    const cleanReminders = [rem1, rem2, rem3]
      .map((n) => Math.min(28, Math.max(1, Number(n) || 1)))
      .sort((a, b) => a - b);

    updateBillingSettings({
      dueDay: cleanDue,
      reminderDays: cleanReminders,
      tataTertib: tataTertib.trim() || undefined,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">
          Pengaturan Penagihan
        </h1>
        <p className="text-sm text-[#444444]">
          Atur tanggal jatuh tempo seragam dan jadwal 3x pengingat WhatsApp
          otomatis.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="brutal-card p-6 sm:p-8 space-y-6 max-w-2xl"
      >
        <div>
          <label className="block text-xs font-bold uppercase mb-1.5">
            Tanggal Jatuh Tempo Setiap Bulan (1 – 28)
          </label>
          <input
            type="number"
            min={1}
            max={28}
            value={dueDay}
            onChange={(e) => setDueDay(Number(e.target.value))}
            className="w-32 px-4 py-2.5 text-sm brutal-input font-mono font-black"
          />
          <p className="text-xs text-[#555555] mt-1.5">
            Default: <strong>Tanggal 1</strong>. Setiap penghuni baru atau
            perpanjangan otomatis jatuh tempo pada tanggal ini di bulan
            berikutnya.
          </p>
        </div>

        <div className="pt-4 border-t-2 border-[#18191F]">
          <label className="block text-xs font-bold uppercase mb-2">
            Jadwal 3x Pengingat Otomatis Wablas (Tanggal dalam Sebulan)
          </label>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            <div>
              <span className="text-[11px] font-mono font-bold block mb-1">
                Pengingat 1
              </span>
              <input
                type="number"
                min={1}
                max={28}
                value={rem1}
                onChange={(e) => setRem1(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm brutal-input font-mono font-black"
              />
            </div>
            <div>
              <span className="text-[11px] font-mono font-bold block mb-1">
                Pengingat 2
              </span>
              <input
                type="number"
                min={1}
                max={28}
                value={rem2}
                onChange={(e) => setRem2(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm brutal-input font-mono font-black"
              />
            </div>
            <div>
              <span className="text-[11px] font-mono font-bold block mb-1">
                Pengingat 3
              </span>
              <input
                type="number"
                min={1}
                max={28}
                value={rem3}
                onChange={(e) => setRem3(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm brutal-input font-mono font-black"
              />
            </div>
          </div>
          <p className="text-xs text-[#555555] mt-2">
            Default: <strong>Tanggal 1, 5, dan 10</strong>. Cron Wablas akan
            mengirim pengingat ke penghuni yang belum lunas pada tanggal-tanggal
            tersebut jam 08:00 WIB.
          </p>
        </div>

        <div className="pt-4 border-t-2 border-[#18191F]">
          <label className="block text-xs font-black uppercase mb-1.5">
            Tata Tertib &amp; Ketentuan Kos (Tampil di Link Pelaporan Kamar)
          </label>
          <textarea
            rows={5}
            value={tataTertib}
            onChange={(e) => setTataTertib(e.target.value)}
            placeholder="Contoh:&#10;1. Jam bertamu maksimal pukul 22.00 WIB&#10;2. Dilarang membawa tamu menginap tanpa izin admin&#10;3. Jaga kebersihan area bersama & buang sampah pada tempatnya"
            className="w-full px-4 py-3 text-sm brutal-input resize-y"
          />
          <p className="text-[11px] text-[#555555] mt-1">
            Isi tata tertib di sini agar otomatis tampil saat penghuni membuka link pelaporan masing-masing kamar.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-4 border-t-2 border-[#18191F]">
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconCheck size={15} /> Simpan Pengaturan
          </button>
          {saved && (
            <span className="text-xs font-mono font-black px-3 py-1 bg-[#00C6AE] border border-[#18191F] rounded-full">
              Tersimpan ke Database!
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
