"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { formatRupiah } from "@/lib/types";
import {
  IconArrowUpRight,
  IconBed,
  IconChat,
  IconCheck,
  IconChevronLeft,
  IconMapPin,
  IconPhone,
  IconShieldCheck,
  IconStar,
} from "@/components/Icons";

interface PublicRoomDetail {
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

function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "#";
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
    ? digits
    : `62${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function RoomDetailContent() {
  const params = useParams<{ roomId: string }>();
  const roomId = params?.roomId;

  const [room, setRoom] = useState<PublicRoomDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!roomId) return;
    fetch(`/api/public/room/${roomId}`, { cache: "no-store" })
      .then((res) =>
        res.ok ? res.json() : Promise.reject("Kamar tidak ditemukan")
      )
      .then((data) => {
        setRoom(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Kamar tidak ditemukan atau sudah dihapus.");
        setLoading(false);
      });
  }, [roomId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF4F1] flex items-center justify-center p-4 font-bold">
        Memuat detail kamar...
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-[#FFF4F1] flex items-center justify-center p-4">
        <div className="brutal-card p-6 max-w-md w-full text-center space-y-4">
          <h1 className="text-lg font-black">Kamar Tidak Ditemukan</h1>
          <p className="text-sm text-[#555555]">{error}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFBD12] text-xs font-black brutal-btn"
          >
            <IconChevronLeft size={15} /> Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const waBookingLink = buildWhatsAppUrl(
    room.nomorAdmin,
    `Halo ${room.namaAdmin}, saya ingin memesan *Kamar ${room.nomorKamar}* di *${room.namaProperti}* (${formatRupiah(
      room.hargaBulanan
    )}/bulan).`
  );

  return (
    <div className="min-h-screen bg-[#FFF4F1] text-[#18191F] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/#kamar"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn"
          >
            <IconChevronLeft size={16} /> Kembali ke Daftar Kamar
          </Link>
          <span
            className={`px-3 py-1 text-xs font-mono font-black border-2 border-[#18191F] rounded-full ${
              room.tersedia
                ? "bg-[#00C6AE] text-[#18191F]"
                : "bg-[#E5E5E5] text-[#555555]"
            }`}
          >
            {room.tersedia ? "TERSEDIA" : "TERISI"}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Foto Kamar + Bintang Rekomendasi */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="brutal-card overflow-hidden bg-[#FFF4CC] flex-1 flex">
              {room.gambar ? (
                <img
                  src={room.gambar}
                  alt={`Kamar ${room.nomorKamar}`}
                  className="w-full h-72 sm:h-full min-h-[300px] object-cover"
                />
              ) : (
                <div className="w-full min-h-[300px] flex flex-col items-center justify-center gap-2 text-[#18191F]/60">
                  <IconBed size={48} />
                  <span className="font-mono font-black text-sm uppercase">
                    Kamar {room.nomorKamar}
                  </span>
                </div>
              )}
            </div>

            <div className="brutal-card p-4 bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-0.5 text-[#FFBD12]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <IconStar key={star} size={18} />
                  ))}
                </div>
                <span className="font-mono font-black text-sm">4.9 / 5.0</span>
              </div>
              <span className="text-xs font-mono font-bold px-3 py-1 bg-[#FFF4CC] border border-[#18191F] rounded-full">
                Rekomendasi Penghuni
              </span>
            </div>
          </div>

          {/* Info & Harga */}
          <div className="lg:col-span-5 brutal-card p-6 space-y-5 bg-[#FFFFFF] flex flex-col justify-between">
            <div>
              <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 bg-[#FFBD12] border border-[#18191F] rounded-full">
                {room.namaProperti}
              </span>
              <h1 className="text-3xl font-black font-mono mt-3">
                Kamar {room.nomorKamar}
              </h1>
              <p className="text-xs sm:text-sm text-[#444444] mt-1.5 flex items-start gap-1.5">
                <IconMapPin size={15} className="shrink-0 mt-0.5 text-[#F95A2C]" />
                <span>{room.alamatProperti}</span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                <span className="text-xs text-[#555555] block">
                  Tarif Bulanan
                </span>
                <span className="text-lg font-black font-mono">
                  {formatRupiah(room.hargaBulanan)}
                </span>
              </div>
              <div className="p-3.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl">
                <span className="text-xs text-[#555555] block">
                  Tarif Tahunan
                </span>
                <span className="text-lg font-black font-mono">
                  {formatRupiah(room.hargaTahunan)}
                </span>
              </div>
            </div>

            <div>
              <span className="text-xs font-mono font-bold uppercase block mb-2">
                Fasilitas Unit
              </span>
              {room.fasilitas.length === 0 ? (
                <p className="text-xs text-[#555555]">Fasilitas standar kos</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {room.fasilitas.map((f) => (
                    <span
                      key={f}
                      className="text-xs font-bold px-2.5 py-1 bg-[#FFF4CC] border border-[#18191F] rounded-lg"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3.5 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl flex items-center justify-between text-xs font-mono">
              <span>Admin: {room.namaAdmin}</span>
              <span className="font-black flex items-center gap-1">
                <IconPhone size={12} /> {room.nomorAdmin}
              </span>
            </div>

            {room.tersedia ? (
              <a
                href={waBookingLink}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 bg-[#F95A2C] text-[#FFFFFF] text-sm font-black brutal-btn flex items-center justify-center gap-2"
              >
                <IconChat size={16} /> Pesan Kamar via WhatsApp
              </a>
            ) : (
              <div className="w-full py-3 bg-[#E5E5E5] text-[#666666] text-sm font-black border-2 border-[#18191F] rounded-xl text-center">
                Kamar Sudah Terisi
              </div>
            )}
          </div>
        </div>

        {/* Bagian Tambahan agar Halaman Detail Rapi & Informatif */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="brutal-card p-5 bg-[#FFF4CC] space-y-1.5">
            <div className="flex items-center gap-2 font-black text-sm">
              <IconCheck size={16} /> Sewa Fleksibel
            </div>
            <p className="text-xs text-[#333333] leading-relaxed">
              Tersedia pilihan sewa bulanan maupun tahunan dengan pembayaran
              Cash, Transfer, atau QRIS.
            </p>
          </div>
          <div className="brutal-card p-5 bg-[#00C6AE]/30 space-y-1.5">
            <div className="flex items-center gap-2 font-black text-sm">
              <IconShieldCheck size={16} /> Layanan Penghuni
            </div>
            <p className="text-xs text-[#333333] leading-relaxed">
              Setiap kamar memiliki link pelaporan khusus untuk kendala
              fasilitas kamar maupun area bersama.
            </p>
          </div>
          <div className="brutal-card p-5 bg-[#FFFFFF] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-black text-sm">
                <IconMapPin size={16} className="text-[#F95A2C]" /> Lokasi Kost
              </div>
              <p className="text-xs text-[#444444] mt-1 line-clamp-2">
                {room.alamatProperti}
              </p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${room.namaProperti} ${room.alamatProperti}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 bg-[#FFBD12] text-xs font-black brutal-btn inline-flex items-center justify-center gap-1.5"
            >
              Buka Google Maps <IconArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PublicRoomDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FFF4F1]" />}>
      <RoomDetailContent />
    </Suspense>
  );
}
