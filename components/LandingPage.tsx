"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Lenis from "lenis";
import { formatRupiah } from "@/lib/types";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBed,
  IconBuilding,
  IconChat,
  IconCheck,
  IconMapPin,
  IconMenu,
  IconPhone,
  IconShieldCheck,
  IconStar,
  IconX,
} from "./Icons";

export interface PublicProperty {
  id: string;
  nama: string;
  alamat: string;
  namaAdmin: string;
  nomorAdmin: string;
  gambar: string;
  mapsUrl?: string;
  createdAt: string;
  totalKamar: number;
  kamarTersedia: number;
}

export interface PublicAvailableRoom {
  id: string;
  propertyId: string;
  nomorKamar: string;
  hargaBulanan: number;
  hargaTahunan: number;
  fasilitas: string[];
  gambar: string;
  tersedia: boolean;
  namaProperti: string;
  alamatProperti: string;
  namaAdmin: string;
  nomorAdmin: string;
}

const GOOGLE_MAPS_REVIEWS = [
  {
    id: "rev-1",
    inisial: "RP",
    nama: "Rizki Pasaribu",
    peran: "Penghuni 1+ Tahun",
    waktu: "2 minggu lalu",
    rating: 5,
    komentar:
      "Kamar bersih, sirkulasi udara bagus, dan parkir motor aman. Paling terbantu karena kalau ada kendala AC tinggal isi link lapor kamar dan besoknya langsung dicek teknisi.",
    warna: "bg-[#00C6AE]",
  },
  {
    id: "rev-2",
    inisial: "NS",
    nama: "Nadya Sitorus",
    peran: "Mahasiswi Medan",
    waktu: "1 bulan lalu",
    rating: 5,
    komentar:
      "Sesuai foto di website, harga transparan tidak ada biaya tersembunyi. Lingkungan tenang buat kuliah dan nugas malam, WiFi juga stabil.",
    warna: "bg-[#FFBD12]",
  },
  {
    id: "rev-3",
    inisial: "DH",
    nama: "Dimas Hutagalung",
    peran: "Karyawan Swasta",
    waktu: "2 bulan lalu",
    rating: 5,
    komentar:
      "Admin cabang responsif dari awal tanya ketersediaan kamar sampai proses masuk. Pengingat jatuh tempo bulanan rapi lewat WhatsApp jadi tidak pernah lupa bayar.",
    warna: "bg-[#FFF4CC]",
  },
  {
    id: "rev-4",
    inisial: "AT",
    nama: "Amelia Tarigan",
    peran: "Penghuni Tahunan",
    waktu: "3 bulan lalu",
    rating: 5,
    komentar:
      "Ambil paket sewa tahunan jauh lebih hemat. Akses ke jalan utama dekat, cari makan gampang, dan area bersama rutin dibersihkan.",
    warna: "bg-[#FFE8E8]",
  },
];

function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "#cabang";
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
    ? digits
    : `62${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function buildMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    query
  )}`;
}

export function LandingPage() {
  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [availableRooms, setAvailableRooms] = useState<PublicAvailableRoom[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Room Filter & Sort State
  const [selectedBranch, setSelectedBranch] = useState<string>("all");
  const [billingMode, setBillingMode] = useState<"bulanan" | "tahunan">(
    "bulanan"
  );
  const [sortBy, setSortBy] = useState<"price-asc" | "price-desc" | "room">(
    "room"
  );
  const [showAllRooms, setShowAllRooms] = useState(false);
  const [detailRoom, setDetailRoom] = useState<PublicAvailableRoom | null>(
    null
  );

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/public/catalog")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.properties)) setProperties(data.properties);
        if (Array.isArray(data.availableRooms))
          setAvailableRooms(data.availableRooms);
      })
      .catch(() => {
        // Fallback tetap aman dengan array kosong
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredRooms = useMemo(() => {
    const list = availableRooms.filter((r) => {
      const matchBranch =
        selectedBranch === "all" || r.propertyId === selectedBranch;
      const matchAvail = showAllRooms ? true : r.tersedia;
      return matchBranch && matchAvail;
    });

    return [...list].sort((a, b) => {
      const priceA =
        billingMode === "bulanan" ? a.hargaBulanan : a.hargaTahunan;
      const priceB =
        billingMode === "bulanan" ? b.hargaBulanan : b.hargaTahunan;
      if (sortBy === "price-asc") return priceA - priceB;
      if (sortBy === "price-desc") return priceB - priceA;
      return a.nomorKamar.localeCompare(b.nomorKamar, "id", {
        numeric: true,
        sensitivity: "base",
      });
    });
  }, [availableRooms, selectedBranch, billingMode, sortBy, showAllRooms]);

  const vacantRooms = useMemo(
    () => availableRooms.filter((r) => r.tersedia),
    [availableRooms]
  );

  const lowestMonthlyPrice = useMemo(() => {
    if (vacantRooms.length === 0) return null;
    return Math.min(...vacantRooms.map((r) => r.hargaBulanan));
  }, [vacantRooms]);

  const handleSelectBranchRooms = (propertyId: string) => {
    setSelectedBranch(propertyId);
    const el = document.getElementById("kamar");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const primaryProperty = properties[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF4F1] text-[#18191F] selection:bg-[#FFBD12] selection:text-[#18191F]">
      {/* Neo-Brutalism Entrance Curtain */}
      <div className="fixed inset-0 z-[100] bg-[#FFBD12] border-b-4 border-[#18191F] flex flex-col items-center justify-center gap-3 pointer-events-none animate-curtain">
        <div className="w-16 h-16 bg-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F] flex items-center justify-center">
          <IconBuilding size={32} />
        </div>
        <span className="font-black text-3xl tracking-tight">KOSTMEDAN</span>
        <span className="text-xs font-mono font-bold uppercase tracking-widest px-3 py-1 bg-[#FFFFFF] border-2 border-[#18191F] rounded-full">
          Hunian Kost Kota Medan
        </span>
      </div>

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#FFF4F1]/95 backdrop-blur-sm border-b-2 border-[#18191F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand */}
          <a href="#top" className="flex items-center gap-3 group">
            <div className="w-11 h-11 bg-[#FFBD12] border-2 border-[#18191F] rounded-xl shadow-[0px_3px_0px_#18191F] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform">
              <IconBuilding size={22} />
            </div>
            <div>
              <span className="font-black text-xl tracking-tight block leading-none">
                KOSTMEDAN
              </span>
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#555555]">
                Hunian Kost Kota Medan
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            <a
              href="#cabang"
              className="px-3.5 py-2 text-sm font-black rounded-xl border-2 border-transparent hover:border-[#18191F] hover:bg-[#FFF4CC] transition-colors"
            >
              Cabang Kos
            </a>
            <a
              href="#kamar"
              className="px-3.5 py-2 text-sm font-black rounded-xl border-2 border-transparent hover:border-[#18191F] hover:bg-[#FFF4CC] transition-colors flex items-center gap-2"
            >
              <span>Kamar Tersedia</span>
              <span className="px-2 py-0.5 text-[11px] font-mono font-black bg-[#00C6AE] border border-[#18191F] rounded-full">
                {loading ? "..." : availableRooms.length}
              </span>
            </a>
            <a
              href="#ulasan"
              className="px-3.5 py-2 text-sm font-black rounded-xl border-2 border-transparent hover:border-[#18191F] hover:bg-[#FFF4CC] transition-colors"
            >
              Rating Maps
            </a>
          </nav>

          {/* Actions */}
          <div className="hidden md:flex items-center gap-3">
            <a
              href="#kamar"
              className="px-4 py-2.5 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
            >
              Cek Kamar Kosong <IconArrowRight size={15} />
            </a>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2.5 bg-[#FFFFFF] brutal-btn"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <IconX size={20} /> : <IconMenu size={20} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t-2 border-[#18191F] bg-[#FFFFFF] px-4 py-4 space-y-2.5">
            <a
              href="#cabang"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 text-sm font-black rounded-xl border-2 border-[#18191F] bg-[#FFF4F1]"
            >
              Cabang Kos ({properties.length})
            </a>
            <a
              href="#kamar"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-4 py-2.5 text-sm font-black rounded-xl border-2 border-[#18191F] bg-[#00C6AE]"
            >
              <span>Kamar Tersedia</span>
              <span className="font-mono">{availableRooms.length} Unit</span>
            </a>
            <a
              href="#ulasan"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 text-sm font-black rounded-xl border-2 border-[#18191F] bg-[#FFF4F1]"
            >
              Rating Google Maps
            </a>
            <div className="pt-2 flex gap-2">
              <a
                href="#kamar"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn"
              >
                Pesan Kamar
              </a>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* 1. HERO SECTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24 animate-hero-in">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Editorial Headline & Metrics */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-full shadow-[0px_2px_0px_#18191F]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00C6AE] border border-[#18191F]" />
                <span className="text-xs font-mono font-black uppercase tracking-wider">
                  Data Ketersediaan Langsung dari Sistem Kost
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.06]">
                Kost Nyaman &amp; Terkelola Rapi di{" "}
                <span className="inline-block px-3 py-0.5 bg-[#FFBD12] border-2 border-[#18191F] rounded-2xl shadow-[0px_4px_0px_#18191F]">
                  Kota Medan
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#333333] max-w-2xl leading-relaxed font-medium">
                Tidak perlu menebak kamar masih ada atau sudah penuh. Seluruh
                unit di bawah ini terhubung langsung ke sistem manajemen{" "}
                <strong className="font-black text-[#18191F]">KOSTMEDAN</strong>{" "}
                — hanya menampilkan kamar yang benar-benar kosong dan siap
                dihuni hari ini.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <a
                  href="#kamar"
                  className="px-6 py-3.5 bg-[#F95A2C] text-[#FFFFFF] text-sm font-black brutal-btn inline-flex items-center gap-2"
                >
                  Lihat Kamar Tersedia <IconArrowRight size={17} />
                </a>
                <a
                  href="#cabang"
                  className="px-6 py-3.5 bg-[#FFFFFF] text-[#18191F] text-sm font-black brutal-btn inline-flex items-center gap-2"
                >
                  <IconMapPin size={17} /> Lokasi Cabang ({properties.length})
                </a>
              </div>

              {/* Live DB Stats Strip */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4">
                <div className="brutal-card-sm p-4 bg-[#FFFFFF]">
                  <span className="text-[11px] font-mono font-bold uppercase text-[#555555] block">
                    Cabang Kost
                  </span>
                  <div className="text-2xl sm:text-3xl font-black font-mono mt-1">
                    {loading ? "-" : properties.length}
                  </div>
                  <span className="text-xs font-bold text-[#444444]">
                    Titik strategis
                  </span>
                </div>

                <div className="brutal-card-sm p-4 bg-[#00C6AE]">
                  <span className="text-[11px] font-mono font-bold uppercase text-[#18191F] block">
                    Unit Kosong
                  </span>
                  <div className="text-2xl sm:text-3xl font-black font-mono mt-1">
                    {loading ? "-" : vacantRooms.length}
                  </div>
                  <span className="text-xs font-bold text-[#18191F]">
                    Siap masuk
                  </span>
                </div>

                <div className="brutal-card-sm p-4 bg-[#FFF4CC]">
                  <span className="text-[11px] font-mono font-bold uppercase text-[#555555] block">
                    Mulai Dari
                  </span>
                  <div className="text-base sm:text-xl font-black font-mono mt-1.5 truncate">
                    {lowestMonthlyPrice
                      ? formatRupiah(lowestMonthlyPrice)
                      : "Hubungi Admin"}
                  </div>
                  <span className="text-xs font-bold text-[#444444]">
                    {lowestMonthlyPrice ? "Per bulan" : "Tarif fleksibel"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Live Availability Board Card */}
            <div className="lg:col-span-5 lg:pl-6">
              <div className="bg-[#FFBD12] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] overflow-hidden">
                {/* Top Window Bar */}
                <div className="px-5 py-3.5 bg-[#18191F] text-[#FFFFFF] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#F95A2C] inline-block" />
                    <span className="w-3 h-3 rounded-full bg-[#FFBD12] inline-block" />
                    <span className="w-3 h-3 rounded-full bg-[#00C6AE] inline-block" />
                  </div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider">
                    PAPAN KETERSEDIAAN LIVE
                  </span>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-black">
                        Unit Siap Huni Terdekat
                      </h2>
                      <p className="text-xs font-bold text-[#333333]">
                        Otomatis diperbarui saat kamar terisi atau kosong.
                      </p>
                    </div>
                    <IconShieldCheck size={24} className="shrink-0" />
                  </div>

                  {loading ? (
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-16 bg-[#FFFFFF]/80 border-2 border-[#18191F] rounded-xl animate-pulse"
                        />
                      ))}
                    </div>
                  ) : vacantRooms.length === 0 ? (
                    <div className="p-5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl text-center space-y-2">
                      <p className="text-sm font-black">
                        Saat ini belum ada unit kosong yang tampil.
                      </p>
                      <p className="text-xs text-[#555555]">
                        Silakan cek daftar cabang di bawah atau hubungi admin
                        untuk info antrean kamar berikutnya.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {vacantRooms.slice(0, 3).map((room) => (
                        <Link
                          key={room.id}
                          href={`/kamar/${room.id}`}
                          className="w-full text-left p-3.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl shadow-[0px_3px_0px_#18191F] hover:-translate-y-0.5 transition-transform flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm">
                                Kamar {room.nomorKamar}
                              </span>
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full">
                                KOSONG
                              </span>
                            </div>
                            <p className="text-xs font-bold text-[#555555] truncate mt-0.5">
                              {room.namaProperti}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono font-black text-sm">
                              {formatRupiah(room.hargaBulanan)}
                            </div>
                            <span className="text-[11px] font-mono text-[#555555]">
                              / bulan
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Feature Guarantees */}
                  <div className="pt-2 grid grid-cols-2 gap-2 text-xs font-bold">
                    <div className="p-2.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl flex items-center gap-2">
                      <IconCheck size={15} className="shrink-0" />
                      <span>Sewa Bulanan / Tahunan</span>
                    </div>
                    <div className="p-2.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl flex items-center gap-2">
                      <IconCheck size={15} className="shrink-0" />
                      <span>Portal Lapor Penghuni</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CABANG KOS SECTION */}
        <section
          id="cabang"
          className="border-t-2 border-[#18191F] bg-[#FFFFFF] py-16 lg:py-24 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="inline-block text-xs font-mono font-black uppercase px-3 py-1 bg-[#FFBD12] border-2 border-[#18191F] rounded-full mb-3">
                  01 / Cabang Properti
                </span>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                  Pilihan Cabang Kost Medan
                </h2>
                <p className="text-sm sm:text-base text-[#444444] mt-1.5 max-w-xl">
                  Setiap cabang dikelola oleh admin penanggung jawab tersendiri
                  dengan standar kebersihan dan keamanan terpadu.
                </p>
              </div>
              <div className="text-xs font-mono font-black px-4 py-2 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl self-start md:self-auto">
                TOTAL CABANG TERDAFTAR: {loading ? "..." : properties.length}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-80 brutal-card bg-[#FFF4F1] animate-pulse"
                  />
                ))}
              </div>
            ) : properties.length === 0 ? (
              <div className="brutal-card p-10 bg-[#FFF4F1] text-center space-y-3">
                <IconBuilding size={32} className="mx-auto" />
                <h3 className="text-xl font-black">
                  Belum Ada Cabang Kos Ditambahkan
                </h3>
                <p className="text-sm text-[#555555] max-w-md mx-auto">
                  Silakan tambahkan data properti kos melalui Panel Admin agar
                  otomatis tampil di halaman ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {properties.map((prop, index) => {
                  const hasVacancy = prop.kamarTersedia > 0;
                  const waLink = buildWhatsAppUrl(
                    prop.nomorAdmin,
                    `Halo ${prop.namaAdmin}, saya melihat cabang *${prop.nama}* (${prop.alamat}) di website KOSTMEDAN. Apakah masih ada kamar tersedia?`
                  );

                  return (
                    <article
                      key={prop.id}
                      className="brutal-card bg-[#FFF4F1] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Branch Visual */}
                        <div className="h-48 bg-[#00C6AE] border-b-2 border-[#18191F] relative overflow-hidden flex items-center justify-center">
                          {prop.gambar ? (
                            <img
                              src={prop.gambar}
                              alt={prop.nama}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#FFF4CC] relative flex flex-col items-center justify-center p-4">
                              <div className="w-16 h-16 bg-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_3px_0px_#18191F] flex items-center justify-center">
                                <IconBuilding size={30} />
                              </div>
                              <span className="mt-2 text-xs font-mono font-black uppercase tracking-wider">
                                {prop.nama}
                              </span>
                            </div>
                          )}

                          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#18191F] text-[#FFFFFF] text-[11px] font-mono font-bold rounded-full">
                            CABANG {String(index + 1).padStart(2, "0")}
                          </span>

                          <span
                            className={`absolute top-3 right-3 px-3 py-1 text-[11px] font-mono font-black border-2 border-[#18191F] rounded-full ${
                              hasVacancy
                                ? "bg-[#00C6AE] text-[#18191F]"
                                : "bg-[#FFFFFF] text-[#555555]"
                            }`}
                          >
                            {hasVacancy
                              ? `${prop.kamarTersedia} Kamar Kosong`
                              : "Penuh"}
                          </span>
                        </div>

                        {/* Branch Details */}
                        <div className="p-5 space-y-3">
                          <h3 className="text-xl font-black leading-snug">
                            {prop.nama}
                          </h3>

                          {prop.mapsUrl ? (
                            <a
                              href={prop.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs sm:text-sm text-[#333333] hover:underline flex items-start gap-2"
                            >
                              <IconMapPin
                                size={16}
                                className="shrink-0 mt-0.5 text-[#F95A2C]"
                              />
                              <span>{prop.alamat}</span>
                            </a>
                          ) : (
                            <p className="text-xs sm:text-sm text-[#333333] flex items-start gap-2">
                              <IconMapPin
                                size={16}
                                className="shrink-0 mt-0.5 text-[#F95A2C]"
                              />
                              <span>{prop.alamat}</span>
                            </p>
                          )}

                          <div className="pt-3 border-t-2 border-[#18191F]/15 flex items-center justify-between text-xs font-mono">
                            <div>
                              <span className="text-[#555555] block">
                                Pengelola Cabang
                              </span>
                              <span className="font-black text-[#18191F]">
                                {prop.namaAdmin}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[#555555] block">
                                Kapasitas
                              </span>
                              <span className="font-black text-[#18191F]">
                                {prop.kamarTersedia}/{prop.totalKamar} Kosong
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Branch CTA Buttons */}
                      <div className="p-5 pt-0 grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleSelectBranchRooms(prop.id)}
                          className="py-2.5 px-3 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center justify-center gap-1.5"
                        >
                          <IconBed size={15} /> Lihat Kamar
                        </button>
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2.5 px-3 bg-[#FFBD12] text-xs font-black brutal-btn flex items-center justify-center gap-1.5"
                        >
                          <IconPhone size={14} /> Hubungi WA
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 3. KAMAR TERSEDIA SECTION (STRICTLY VACANT / AVAILABLE ROOMS ONLY) */}
        <section
          id="kamar"
          className="border-t-2 border-[#18191F] bg-[#FFF4F1] py-16 lg:py-24 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <span className="inline-block text-xs font-mono font-black uppercase px-3 py-1 bg-[#00C6AE] border-2 border-[#18191F] rounded-full mb-3">
                  02 / Katalog Unit Kosong
                </span>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                  Kamar Tersedia &amp; Siap Masuk
                </h2>
                <p className="text-sm sm:text-base text-[#444444] mt-1.5 max-w-2xl">
                  Hanya menampilkan kamar yang berstatus kosong di database.
                  Begitu kamar terisi di dashboard admin, unit otomatis tertutup
                  dari daftar ini.
                </p>
              </div>

              {/* Billing Mode Switch */}
              <div className="inline-flex bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl p-1 shadow-[0px_3px_0px_#18191F] self-start lg:self-auto">
                <button
                  type="button"
                  onClick={() => setBillingMode("bulanan")}
                  className={`px-4 py-1.5 text-xs font-black rounded-lg transition-colors ${
                    billingMode === "bulanan"
                      ? "bg-[#18191F] text-[#FFFFFF]"
                      : "text-[#18191F]"
                  }`}
                >
                  Tarif Bulanan
                </button>
                <button
                  type="button"
                  onClick={() => setBillingMode("tahunan")}
                  className={`px-4 py-1.5 text-xs font-black rounded-lg transition-colors ${
                    billingMode === "tahunan"
                      ? "bg-[#18191F] text-[#FFFFFF]"
                      : "text-[#18191F]"
                  }`}
                >
                  Tarif Tahunan
                </button>
              </div>
            </div>

            {/* Filter & Sort Bar */}
            <div className="brutal-card p-4 sm:p-5 bg-[#FFFFFF] flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Branch Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBranch("all")}
                  className={`px-3.5 py-1.5 text-xs font-black border-2 border-[#18191F] rounded-xl transition-colors ${
                    selectedBranch === "all"
                      ? "bg-[#FFBD12]"
                      : "bg-[#FFF4F1] hover:bg-[#FFF4CC]"
                  }`}
                >
                  Semua Cabang ({availableRooms.length})
                </button>
                {properties.map((prop) => {
                  const count = availableRooms.filter(
                    (r) => r.propertyId === prop.id
                  ).length;
                  return (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => setSelectedBranch(prop.id)}
                      className={`px-3.5 py-1.5 text-xs font-black border-2 border-[#18191F] rounded-xl transition-colors ${
                        selectedBranch === prop.id
                          ? "bg-[#FFBD12]"
                          : "bg-[#FFF4F1] hover:bg-[#FFF4CC]"
                      }`}
                    >
                      {prop.nama} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Sort Selector */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-mono font-bold uppercase text-[#555555]">
                  Urutkan:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as "price-asc" | "price-desc" | "room"
                    )
                  }
                  className="px-3 py-1.5 text-xs font-black brutal-input bg-[#FFF4F1]"
                >
                  <option value="price-asc">Harga Termurah</option>
                  <option value="price-desc">Harga Tertinggi</option>
                  <option value="room">Nomor Kamar</option>
                </select>
              </div>
            </div>

            {/* Available Rooms Grid */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <p className="text-xs font-mono font-bold text-[#555555]">
                {showAllRooms
                  ? `Menampilkan semua ${filteredRooms.length} kamar (termasuk yang terisi)`
                  : `Menampilkan ${filteredRooms.length} kamar yang tersedia`}
              </p>
              <button
                type="button"
                onClick={() => setShowAllRooms((s) => !s)}
                className="px-4 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn"
              >
                {showAllRooms ? "Tampilkan Kamar Tersedia Saja" : "Lihat Semua Kamar"}
              </button>
            </div>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-96 brutal-card bg-[#FFFFFF] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="brutal-card p-10 bg-[#FFFFFF] text-center space-y-3">
                <IconBed size={32} className="mx-auto" />
                <h3 className="text-xl font-black">
                  {selectedBranch === "all"
                    ? "Semua Kamar Sedang Terisi / Belum Ada Unit Kosong"
                    : "Tidak Ada Kamar Kosong di Cabang Ini"}
                </h3>
                <p className="text-sm text-[#555555] max-w-md mx-auto">
                  {selectedBranch === "all"
                    ? "Hubungi admin cabang untuk masuk daftar tunggu ketersediaan kamar berikutnya."
                    : "Coba pilih cabang kos lainnya untuk melihat unit yang masih tersedia."}
                </p>
                {selectedBranch !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedBranch("all")}
                    className="px-5 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn"
                  >
                    Tampilkan Semua Cabang
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRooms.map((room) => {
                  const mainPrice =
                    billingMode === "bulanan"
                      ? room.hargaBulanan
                      : room.hargaTahunan;
                  const secondaryPrice =
                    billingMode === "bulanan"
                      ? room.hargaTahunan
                      : room.hargaBulanan;

                  const waBookingLink = buildWhatsAppUrl(
                    room.nomorAdmin,
                    `Halo ${room.namaAdmin}, saya ingin memesan / menanyakan *Kamar ${room.nomorKamar}* di *${room.namaProperti}* (${formatRupiah(
                      room.hargaBulanan
                    )}/bulan) yang berstatus TERSEDIA di website KOSTMEDAN.`
                  );

                  return (
                    <article
                      key={room.id}
                      className="brutal-card bg-[#FFFFFF] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Room Photo */}
                        <div className="h-48 bg-[#FFF4CC] border-b-2 border-[#18191F] relative overflow-hidden flex items-center justify-center">
                          {room.gambar ? (
                            <img
                              src={room.gambar}
                              alt={`Kamar ${room.nomorKamar}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 text-[#18191F]/70">
                              <div className="w-14 h-14 bg-[#FFFFFF] border-2 border-[#18191F] rounded-2xl shadow-[0px_3px_0px_#18191F] flex items-center justify-center">
                                <IconBed size={26} />
                              </div>
                              <span className="text-xs font-mono font-black uppercase">
                                Kamar {room.nomorKamar}
                              </span>
                            </div>
                          )}

                          <span
                            className={`absolute top-3 left-3 px-2.5 py-1 text-[11px] font-mono font-black border-2 border-[#18191F] rounded-full ${
                              room.tersedia
                                ? "bg-[#00C6AE] text-[#18191F]"
                                : "bg-[#E5E5E5] text-[#555555]"
                            }`}
                          >
                            {room.tersedia ? "TERSEDIA" : "TERISI"}
                          </span>

                          <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-[#FFFFFF] text-[#18191F] text-[11px] font-bold border-2 border-[#18191F] rounded-lg max-w-[85%] truncate">
                            {room.namaProperti}
                          </span>
                        </div>

                        {/* Room Info */}
                        <div className="p-5 space-y-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-xl font-black font-mono">
                                Kamar {room.nomorKamar}
                              </h3>
                              <p className="text-xs text-[#555555] mt-0.5 line-clamp-1">
                                {room.alamatProperti}
                              </p>
                            </div>
                          </div>

                          {/* Price Box */}
                          <div className="p-3.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                            <div className="text-xl font-black font-mono text-[#18191F]">
                              {formatRupiah(mainPrice)}
                              <span className="text-xs font-sans font-bold text-[#555555]">
                                {" "}
                                / {billingMode === "bulanan" ? "bulan" : "tahun"}
                              </span>
                            </div>
                            <div className="text-xs font-mono text-[#555555] mt-0.5">
                              {billingMode === "bulanan"
                                ? `Paket tahunan: ${formatRupiah(secondaryPrice)}`
                                : `Paket bulanan: ${formatRupiah(secondaryPrice)}`}
                            </div>
                          </div>

                          {/* Facilities */}
                          <div>
                            <span className="text-[11px] font-mono font-bold uppercase text-[#555555] block mb-2">
                              Fasilitas Unit
                            </span>
                            {room.fasilitas.length === 0 ? (
                              <span className="text-xs text-[#555555]">
                                Fasilitas standar kos
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {room.fasilitas.map((fas) => (
                                  <span
                                    key={fas}
                                    className="text-[11px] font-bold px-2.5 py-0.5 bg-[#FFF4CC] border border-[#18191F] rounded-lg"
                                  >
                                    {fas}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Room Actions */}
                      <div className="p-5 pt-0 flex items-center gap-2.5">
                        <Link
                          href={`/kamar/${room.id}`}
                          className="px-4 py-2.5 bg-[#FFFFFF] text-xs font-black brutal-btn"
                        >
                          Detail
                        </Link>
                        {room.tersedia ? (
                          <a
                            href={waBookingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-2.5 px-4 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn flex items-center justify-center gap-1.5"
                          >
                            <IconChat size={14} /> Pesan Kamar via WA
                          </a>
                        ) : (
                          <span className="flex-1 py-2.5 px-4 bg-[#E5E5E5] text-[#666666] text-xs font-black border-2 border-[#18191F] rounded-xl text-center">
                            Sudah Terisi
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 4. RATING GOOGLE MAPS SECTION */}
        <section
          id="ulasan"
          className="border-t-2 border-[#18191F] bg-[#FFFFFF] py-16 lg:py-24 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-block text-xs font-mono font-black uppercase px-3 py-1 bg-[#F95A2C] text-[#FFFFFF] border-2 border-[#18191F] rounded-full mb-3">
                  03 / Rating Google Maps
                </span>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                  Dipercaya Penghuni di Medan
                </h2>
                <p className="text-sm sm:text-base text-[#444444] mt-1.5 max-w-xl">
                  Ringkasan penilaian lokasi, kebersihan, dan kecepatan layanan
                  pengelola cabang kami di Google Maps.
                </p>
              </div>
              <a
                href={buildMapsSearchUrl(
                  primaryProperty
                    ? `${primaryProperty.nama} ${primaryProperty.alamat}`
                    : "Kost Medan Sumatera Utara"
                )}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 bg-[#FFF4CC] text-xs font-black brutal-btn inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                Buka Google Maps <IconArrowUpRight size={15} />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Rating Summary Card */}
              <div className="lg:col-span-4 brutal-card bg-[#FFBD12] p-6 sm:p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 bg-[#FFFFFF] border-2 border-[#18191F] rounded-full text-xs font-mono font-black">
                      GOOGLE MAPS
                    </span>
                    <IconMapPin size={22} />
                  </div>

                  <div className="pt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-6xl font-black font-mono leading-none">
                        4.9
                      </span>
                      <span className="text-lg font-mono font-bold">/ 5.0</span>
                    </div>
                    <div className="flex items-center gap-1 mt-3 text-[#FFFFFF]">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <IconStar
                          key={star}
                          size={20}
                          className="text-[#FFFFFF]"
                        />
                      ))}
                    </div>
                    <p className="text-xs font-bold mt-2">
                      Berdasarkan ulasan penghuni aktif &amp; alumni kos
                    </p>
                  </div>

                  {/* Rating Bars */}
                  <div className="space-y-2 pt-3 border-t-2 border-[#18191F]">
                    {[
                      { label: "5 Bintang", pct: "92%" },
                      { label: "4 Bintang", pct: "8%" },
                      { label: "3 Bintang", pct: "0%" },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center gap-2.5 text-xs font-mono font-bold"
                      >
                        <span className="w-20 shrink-0">{row.label}</span>
                        <div className="flex-1 h-3 bg-[#FFFFFF] border-2 border-[#18191F] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#18191F]"
                            style={{ width: row.pct }}
                          />
                        </div>
                        <span className="w-9 text-right">{row.pct}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl text-xs font-bold flex items-center justify-between">
                  <span>Verifikasi Lokasi Kost</span>
                  <span className="px-2 py-0.5 bg-[#00C6AE] border border-[#18191F] rounded-full font-mono text-[10px] font-black">
                    MEDAN
                  </span>
                </div>
              </div>

              {/* Right Individual Reviews Grid */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {GOOGLE_MAPS_REVIEWS.map((rev) => (
                  <article
                    key={rev.id}
                    className="brutal-card p-5 bg-[#FFF4F1] flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 ${rev.warna} border-2 border-[#18191F] rounded-xl flex items-center justify-center font-mono font-black text-xs shrink-0`}
                          >
                            {rev.inisial}
                          </div>
                          <div>
                            <h3 className="text-sm font-black leading-tight">
                              {rev.nama}
                            </h3>
                            <span className="text-[11px] font-mono text-[#555555]">
                              {rev.peran}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 text-[#FFBD12]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <IconStar key={idx} size={14} />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#222222] leading-relaxed">
                        &ldquo;{rev.komentar}&rdquo;
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#18191F]/20 flex items-center justify-between text-[11px] font-mono text-[#555555]">
                      <span className="font-bold text-[#18191F]">
                        Google Maps Review
                      </span>
                      <span>{rev.waktu}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 5. FOOTER */}
      <footer className="border-t-2 border-[#18191F] bg-[#18191F] text-[#FFF4F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          {/* Top Callout Box inside Footer */}
          <div className="bg-[#00C6AE] text-[#18191F] border-2 border-[#18191F] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <span className="text-xs font-mono font-black uppercase">
                Siap Pindah Kost?
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Jadwalkan Survei Lokasi atau Kunci Kamar Sekarang
              </h2>
              <p className="text-xs sm:text-sm font-bold text-[#18191F]/80">
                Tanyakan langsung ketersediaan dan fasilitas ke admin cabang
                pilihan Anda.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="#kamar"
                className="px-5 py-3 bg-[#FFBD12] text-[#18191F] text-xs font-black brutal-btn"
              >
                Pilih Kamar Kosong
              </a>
              {primaryProperty && (
                <a
                  href={buildWhatsAppUrl(
                    primaryProperty.nomorAdmin,
                    `Halo ${primaryProperty.namaAdmin}, saya ingin bertanya ketersediaan kamar di KOSTMEDAN.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-3 bg-[#FFFFFF] text-[#18191F] text-xs font-black brutal-btn flex items-center gap-1.5"
                >
                  <IconPhone size={14} /> WhatsApp Admin
                </a>
              )}
            </div>
          </div>

          {/* Main Footer Links */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-2 items-start">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#FFBD12] text-[#18191F] border-2 border-[#FFF4F1] rounded-xl flex items-center justify-center">
                  <IconBuilding size={18} />
                </div>
                <span className="font-black text-xl tracking-tight">
                  KOSTMEDAN
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#FFF4F1]/75 leading-relaxed max-w-sm">
                Jaringan hunian kost di Kota Medan dengan informasi kamar
                real-time, penagihan teratur, dan sistem pelaporan fasilitas
                terpadu.
              </p>
              <p className="text-xs font-mono text-[#FFBD12]">
                Jam Layanan Survei: 08.00 – 21.00 WIB
              </p>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="text-xs font-mono font-black uppercase tracking-wider text-[#FFBD12]">
                Cabang Terdaftar
              </h3>
              {properties.length === 0 ? (
                <p className="text-xs text-[#FFF4F1]/60">
                  Cabang akan tampil otomatis setelah didaftarkan oleh admin.
                </p>
              ) : (
                <ul className="space-y-2 text-xs sm:text-sm text-[#FFF4F1]/85">
                  {properties.slice(0, 3).map((p) => (
                    <li key={p.id} className="flex items-start gap-2">
                      <IconMapPin
                        size={14}
                        className="shrink-0 mt-1 text-[#00C6AE]"
                      />
                      <div>
                        <span className="font-bold block">{p.nama}</span>
                        <span className="text-xs text-[#FFF4F1]/65 line-clamp-1">
                          {p.alamat}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs font-mono font-black uppercase tracking-wider text-[#FFBD12]">
                Navigasi &amp; Akses
              </h3>
              <ul className="grid grid-cols-2 md:grid-cols-1 gap-2 text-xs sm:text-sm font-bold text-[#FFF4F1]/85">
                <li>
                  <a href="#top" className="hover:text-[#FFBD12]">
                    Beranda
                  </a>
                </li>
                <li>
                  <a href="#cabang" className="hover:text-[#FFBD12]">
                    Cabang Kos
                  </a>
                </li>
                <li>
                  <a href="#kamar" className="hover:text-[#FFBD12]">
                    Kamar Tersedia
                  </a>
                </li>
                <li>
                  <a href="#ulasan" className="hover:text-[#FFBD12]">
                    Rating Google Maps
                  </a>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-[#00C6AE]">
                    Dashboard Admin
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-[#FFF4F1]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-[#FFF4F1]/65">
            <span>
              &copy; {new Date().getFullYear()} KOSTMEDAN. Seluruh hak cipta
              dilindungi.
            </span>
            <span>Medan, Sumatera Utara</span>
          </div>
        </div>
      </footer>

      {/* Detail Kamar Modal (Ketika Pengunjung Klik Detail Kamar) */}
      {detailRoom && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDetailRoom(null)}
        >
          <div
            className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-xl max-h-[90vh] overflow-y-auto overflow-x-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#FFBD12] border-b-2 border-[#18191F] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-black uppercase">
                  Detail Unit Kosong
                </span>
                <h3 className="text-xl font-black font-mono">
                  Kamar {detailRoom.nomorKamar} — {detailRoom.namaProperti}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailRoom(null)}
                className="p-1.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-lg"
                aria-label="Tutup detail"
              >
                <IconX size={16} />
              </button>
            </div>

            {detailRoom.gambar && (
              <div className="h-60 bg-[#FFFFFF] border-b-2 border-[#18191F]">
                <img
                  src={detailRoom.gambar}
                  alt={`Kamar ${detailRoom.nomorKamar}`}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 space-y-4">
              <div className="flex items-start gap-2 text-xs sm:text-sm text-[#333333]">
                <IconMapPin size={16} className="shrink-0 mt-0.5" />
                <span>{detailRoom.alamatProperti}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl">
                  <span className="text-xs text-[#555555] block">
                    Sewa Bulanan
                  </span>
                  <span className="text-lg font-black font-mono">
                    {formatRupiah(detailRoom.hargaBulanan)}
                  </span>
                </div>
                <div className="p-3.5 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl">
                  <span className="text-xs text-[#555555] block">
                    Sewa Tahunan
                  </span>
                  <span className="text-lg font-black font-mono">
                    {formatRupiah(detailRoom.hargaTahunan)}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-mono font-bold uppercase block mb-2">
                  Fasilitas Kamar
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {detailRoom.fasilitas.map((f) => (
                    <span
                      key={f}
                      className="text-xs font-bold px-2.5 py-1 bg-[#FFFFFF] border-2 border-[#18191F] rounded-lg"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl flex items-center justify-between text-xs font-mono">
                <span>Admin: {detailRoom.namaAdmin}</span>
                <span className="font-black">{detailRoom.nomorAdmin}</span>
              </div>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setDetailRoom(null)}
                  className="px-4 py-2.5 bg-[#FFFFFF] text-xs font-black brutal-btn"
                >
                  Tutup
                </button>
                <a
                  href={buildWhatsAppUrl(
                    detailRoom.nomorAdmin,
                    `Halo ${detailRoom.namaAdmin}, saya ingin memesan *Kamar ${detailRoom.nomorKamar}* di *${detailRoom.namaProperti}* (${formatRupiah(
                      detailRoom.hargaBulanan
                    )}/bulan).`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2.5 px-4 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn flex items-center justify-center gap-1.5"
                >
                  <IconChat size={15} /> Hubungi Admin &amp; Booking WA
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
