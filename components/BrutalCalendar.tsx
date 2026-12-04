"use client";

import React, { useState } from "react";
import { IconCalendar, IconChevronLeft, IconChevronRight } from "./Icons";

interface BrutalCalendarProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
}

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const HARI_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function BrutalCalendar({ value, onChange }: BrutalCalendarProps) {
  const initial = value ? new Date(value + "T00:00:00") : new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    onChange(`${viewYear}-${mm}-${dd}`);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-2.5 text-sm brutal-input font-mono font-bold flex items-center justify-between bg-[#FFFFFF]"
      >
        <span>{value || "Pilih Tanggal"}</span>
        <IconCalendar size={16} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 w-72 bg-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_5px_0px_#18191F] p-4 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b-2 border-[#18191F]">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-lg"
            >
              <IconChevronLeft size={14} />
            </button>
            <span className="text-xs font-black uppercase tracking-wide">
              {BULAN_ID[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-lg"
            >
              <IconChevronRight size={14} />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {HARI_ID.map((h) => (
              <div
                key={h}
                className="text-[10px] font-mono font-black text-[#555555] py-1"
              >
                {h}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDay }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const mm = String(viewMonth + 1).padStart(2, "0");
              const dd = String(day).padStart(2, "0");
              const dateStr = `${viewYear}-${mm}-${dd}`;
              const isSelected = value === dateStr;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`py-1.5 text-xs font-mono font-bold rounded-lg border-2 transition-colors ${
                    isSelected
                      ? "bg-[#F95A2C] text-[#FFFFFF] border-[#18191F]"
                      : "bg-[#FFF4F1] text-[#18191F] border-transparent hover:border-[#18191F] hover:bg-[#FFBD12]"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
