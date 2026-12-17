export type BillingCycle = "bulanan" | "tahunan";
export type PaymentMethod = "Cash" | "Transfer" | "QRIS";
export type ReportStatus = "Baru" | "Diproses" | "Selesai";
export type TransactionType = "pemasukan" | "pengeluaran";

export interface Property {
  id: string;
  nama: string;
  alamat: string;
  namaAdmin: string;
  nomorAdmin: string;
  gambar: string;
  mapsUrl?: string;
  createdAt: string;
}

export interface Room {
  id: string;
  propertyId: string;
  nomorKamar: string;
  hargaBulanan: number;
  hargaTahunan: number;
  fasilitas: string[];
  gambar: string;
}

export interface Tenant {
  id: string;
  propertyId: string;
  roomId: string;
  nama: string;
  noHp: string;
  tipeSewa: BillingCycle;
  tanggalMasuk: string; // YYYY-MM-DD
  jatuhTempoBerikutnya: string; // YYYY-MM-DD
  catatan: string;
  fotoKtp?: string;
  hasKtp?: boolean;
}

export interface TenantReport {
  id: string;
  propertyId: string;
  roomId: string;
  namaPenghuni: string;
  kategori: string;
  judul: string;
  deskripsi: string;
  tanggal: string; // YYYY-MM-DD
  status: ReportStatus;
  gambar?: string;
}

export interface FinanceTransaction {
  id: string;
  propertyId: string;
  tanggal: string; // YYYY-MM-DD
  tipe: TransactionType;
  kategori: string;
  deskripsi: string;
  jumlah: number;
  buktiBayar?: string;
  hasBukti?: boolean;
}

export interface BillingSettings {
  dueDay: number; // default 1
  reminderDays: number[]; // default [1, 5, 10]
  tataTertib?: string;
}

export const FASILITAS_OPTIONS = [
  "AC",
  "WiFi",
  "Kamar Mandi Dalam",
  "Kasur",
  "Lemari",
  "Meja Belajar",
  "Parkir Motor",
  "Dapur Bersama",
  "Laundry",
  "CCTV 24 Jam",
];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRibuan(value: string | number): string {
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function parseRibuan(value: string): string {
  return value.replace(/\D/g, "");
}

const BULAN_INDO = [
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

export function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return "-";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = BULAN_INDO[monthIdx] ?? parts[1];
  return `${day} ${monthName} ${year}`;
}

export function formatBulanIndo(monthStr: string): string {
  if (!monthStr) return "-";
  const parts = monthStr.split("-");
  if (parts.length !== 2) return monthStr;
  const monthIdx = Number(parts[1]) - 1;
  return `${BULAN_INDO[monthIdx] ?? parts[1]} ${parts[0]}`;
}

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addMonthsToDate(
  dateStr: string,
  months: number,
  fixedDay?: number
): string {
  const date = new Date(dateStr + "T00:00:00");
  date.setMonth(date.getMonth() + months);
  if (fixedDay && fixedDay >= 1 && fixedDay <= 28) {
    date.setDate(fixedDay);
  }
  return formatLocalDate(date);
}

export function addYearsToDate(dateStr: string, years: number): string {
  const date = new Date(dateStr + "T00:00:00");
  date.setFullYear(date.getFullYear() + years);
  return formatLocalDate(date);
}

export function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}
