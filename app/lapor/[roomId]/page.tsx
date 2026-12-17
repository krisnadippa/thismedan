"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { compressImage } from "@/lib/image";
import { IconAlert, IconCheck, IconUpload } from "@/components/Icons";

interface RoomInfo {
  roomId: string;
  nomorKamar: string;
  hargaBulanan?: number;
  hargaTahunan?: number;
  propertyId: string;
  namaProperti: string;
  alamatProperti: string;
  namaPenghuni: string | null;
  tipeSewa?: "bulanan" | "tahunan" | null;
  jatuhTempoBerikutnya?: string | null;
  tataTertib?: string | null;
  pendingProofImage?: string | null;
}

function LaporKamarContent() {
  const params = useParams<{ roomId: string }>();
  const roomId = params?.roomId;

  const [info, setInfo] = useState<RoomInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [mode, setMode] = useState<"keluhan" | "bayar">("keluhan");
  const [lingkup, setLingkup] = useState<"Kamar" | "Fasilitas Umum">("Kamar");
  const [kategori, setKategori] = useState("Kerusakan");
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [gambar, setGambar] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    if (!roomId) return;
    fetch(`/api/lapor/${roomId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject("Kamar tidak ditemukan")))
      .then((data) => {
        setInfo(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Link pelaporan tidak valid atau kamar tidak ditemukan.");
        setLoading(false);
      });
  }, [roomId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 800, 0.72);
      setGambar(compressed);
    } catch {
      // Abaikan
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!info) return;
    if (mode === "keluhan" && !judul.trim()) return;
    if (mode === "bayar" && !gambar) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/lapor/${info.roomId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "bayar"
            ? {
                namaPenghuni: info.namaPenghuni || "Penghuni",
                lingkup: "Kamar",
                kategori: "Pembayaran Sewa",
                judul: `Konfirmasi Pembayaran Kamar ${info.nomorKamar}`,
                deskripsi:
                  deskripsi.trim() ||
                  "Penghuni mengunggah bukti pembayaran sewa kamar.",
                gambar,
              }
            : {
                namaPenghuni: info.namaPenghuni || "Penghuni",
                lingkup,
                kategori,
                judul: judul.trim(),
                deskripsi: deskripsi.trim(),
                gambar,
              }
        ),
      });
      if (res.ok) {
        if (mode === "bayar" && gambar) {
          setInfo((prev) =>
            prev ? { ...prev, pendingProofImage: gambar } : prev
          );
        }
        setSubmitted(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF4F1] flex items-center justify-center p-4 font-bold">
        Memuat data kamar...
      </div>
    );
  }

  if (error || !info) {
    return (
      <div className="min-h-screen bg-[#FFF4F1] flex items-center justify-center p-4">
        <div className="brutal-card p-6 max-w-md w-full text-center space-y-2">
          <IconAlert size={28} className="mx-auto" />
          <h1 className="text-lg font-black">Halaman Tidak Ditemukan</h1>
          <p className="text-sm text-[#555555]">{error}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#FFF4F1] flex items-center justify-center p-4">
        <div className="brutal-card p-8 max-w-md w-full text-center space-y-4 bg-[#00C6AE]">
          <div className="w-12 h-12 bg-[#FFFFFF] border-2 border-[#18191F] rounded-full flex items-center justify-center mx-auto">
            <IconCheck size={24} />
          </div>
          <h1 className="text-2xl font-black">
            {mode === "bayar"
              ? "Bukti Bayar Sudah Dikirim!"
              : "Laporan Terkirim!"}
          </h1>
          <p className="text-sm font-bold">
            {mode === "bayar"
              ? "Bukti bayar sudah dikirim, tunggu dicek admin ya."
              : `Terima kasih ${info.namaPenghuni || "Penghuni"}. Laporan Anda untuk ${info.namaProperti} (Kamar ${info.nomorKamar}) sudah masuk ke admin.`}
          </p>
          <button
            type="button"
            onClick={() => {
              setJudul("");
              setDeskripsi("");
              setGambar("");
              setMode("keluhan");
              setSubmitted(false);
            }}
            className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-black brutal-btn"
          >
            {mode === "bayar"
              ? "Kembali ke Halaman Kamar"
              : "Kirim Laporan Lainnya"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF4F1] py-8 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="brutal-card p-5 bg-[#FFBD12]">
          <span className="text-[11px] font-mono font-bold uppercase px-2.5 py-0.5 bg-[#FFFFFF] border border-[#18191F] rounded-full">
            Form Pelaporan Penghuni
          </span>
          <h1 className="text-2xl font-black mt-2">{info.namaProperti}</h1>
          <p className="text-xs font-bold mt-0.5">{info.alamatProperti}</p>
          <div className="mt-3 pt-3 border-t-2 border-[#18191F] grid grid-cols-2 gap-2 text-xs font-mono">
            <div>
              <span className="block text-[#444444]">Penghuni:</span>
              <span className="font-black">
                {info.namaPenghuni || "Penghuni Kamar"}
              </span>
            </div>
            <div>
              <span className="block text-[#444444]">Nomor Kamar:</span>
              <span className="font-black">{info.nomorKamar}</span>
            </div>
          </div>
        </div>

        {/* Status Tagihan Kamar */}
        {info.jatuhTempoBerikutnya && (() => {
          const today = new Date().toISOString().split("T")[0];
          const isOverdue = info.jatuhTempoBerikutnya <= today;
          const diffDays = Math.max(
            0,
            Math.floor(
              (new Date(today).getTime() -
                new Date(info.jatuhTempoBerikutnya).getTime()) /
                (1000 * 60 * 60 * 24)
            )
          );
          const tagihanNominal =
            info.tipeSewa === "tahunan"
              ? info.hargaTahunan || 0
              : info.hargaBulanan || 0;
          return (
            <div
              className={`brutal-card p-5 space-y-3 ${
                isOverdue ? "bg-[#FFE5DD]" : "bg-[#E6FAF7]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span
                    className={`text-[10px] font-mono font-black uppercase px-2.5 py-0.5 border border-[#18191F] rounded-full ${
                      isOverdue
                        ? "bg-[#F95A2C] text-[#FFFFFF]"
                        : "bg-[#00C6AE] text-[#18191F]"
                    }`}
                  >
                    {isOverdue
                      ? diffDays > 0
                        ? `Belum Bayar (Terlambat ${diffDays} hr)`
                        : "Jatuh Tempo Hari Ini"
                      : "Status Sewa: Aman / Lunas"}
                  </span>
                  <div className="text-xs font-bold mt-2">
                    Jatuh Tempo: {info.jatuhTempoBerikutnya}
                    {tagihanNominal > 0 && (
                      <> • Tagihan: Rp {tagihanNominal.toLocaleString("id-ID")}</>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMode(mode === "bayar" ? "keluhan" : "bayar")}
                  className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn"
                >
                  {mode === "bayar"
                    ? "Kembali ke Form Keluhan"
                    : info.pendingProofImage
                    ? "Upload Ulang Bukti Bayar"
                    : "Upload Bukti Pembayaran"}
                </button>
              </div>
              {info.pendingProofImage && (
                <div className="pt-3 border-t-2 border-[#18191F] space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-black px-2.5 py-1 bg-[#00C6AE] border border-[#18191F] rounded-full">
                    <IconCheck size={13} /> Bukti Bayar Sudah Diupload (Menunggu Cek Admin)
                  </div>
                  <img
                    src={info.pendingProofImage}
                    alt="Preview Bukti Bayar"
                    className="w-full max-h-40 object-contain rounded-xl border-2 border-[#18191F] bg-[#FFFFFF]"
                  />
                </div>
              )}
            </div>
          );
        })()}

        {/* Preview Ketentuan & Tata Tertib Kos */}
        <div className="brutal-card p-5 bg-[#FFF4CC] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-[#FFFFFF] border border-[#18191F] rounded-full">
                Preview Ketentuan Kos
              </span>
              <h2 className="text-base font-black mt-1">
                Tata Tertib & Kenyamanan Bersama
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowRules((s) => !s)}
              className="px-3 py-1.5 bg-[#FFFFFF] text-xs font-black brutal-btn shrink-0"
            >
              {showRules ? "Tutup" : "Baca S&K"}
            </button>
          </div>

          {showRules && info.tataTertib && (
            <div className="pt-3 border-t-2 border-[#18191F] text-xs font-semibold whitespace-pre-line leading-relaxed">
              {info.tataTertib}
            </div>
          )}

          {showRules && !info.tataTertib && (
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#222222] pt-2 border-t-2 border-[#18191F]">
              <li>
                Pembayaran sewa dilakukan maksimal pada tanggal jatuh tempo
                setiap bulan/tahun.
              </li>
              <li>
                Menjaga ketenangan dan kebersihan kamar serta fasilitas umum
                bersama.
              </li>
              <li>
                Tamu dilarang menginap tanpa izin admin atau pengelola kos.
              </li>
              <li>
                Dilarang merokok di dalam kamar dan dilarang membawa barang
                terlarang.
              </li>
              <li>
                Kerusakan fasilitas akibat kelalaian penghuni menjadi tanggung
                jawab penghuni.
              </li>
            </ol>
          )}
        </div>

        <form onSubmit={handleSubmit} className="brutal-card p-6 space-y-4">
          {mode === "bayar" && (
            <div className="p-3 bg-[#FFF4CC] border-2 border-[#18191F] rounded-xl text-xs font-bold">
              Silakan upload foto / screenshot bukti transfer pembayaran sewa
              kamar. Admin akan memverifikasi dan memperpanjang masa sewa Anda.
            </div>
          )}

          {mode === "keluhan" && (
            <>
              <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Area Keluhan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["Kamar", "Fasilitas Umum"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLingkup(item)}
                  className={`py-2 text-xs font-black border-2 border-[#18191F] rounded-xl ${
                    lingkup === item ? "bg-[#00C6AE]" : "bg-[#FFFFFF]"
                  }`}
                >
                  {item === "Kamar"
                    ? `Kamar ${info.nomorKamar}`
                    : "Fasilitas Umum"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Kategori
            </label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full px-4 py-2.5 text-sm brutal-input font-bold"
            >
              <option value="Kerusakan">Kerusakan</option>
              <option value="AC / Elektronik">AC / Elektronik</option>
              <option value="WiFi / Jaringan">WiFi / Jaringan</option>
              <option value="Air / Pipa">Air / Pipa</option>
              <option value="Kebersihan">Kebersihan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Judul Keluhan *
            </label>
            <input
              required
              type="text"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: AC tidak dingin / Keran bocor"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>
          </>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Deskripsi Detail
            </label>
            <textarea
              rows={3}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Jelaskan kondisi keluhan..."
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Foto Keluhan (Opsional)
            </label>
            <label className="flex items-center gap-2.5 px-4 py-3 bg-[#FFF4CC] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
              <IconUpload size={16} />
              <span>
                {gambar ? "Foto terlampir (klik untuk ganti)" : "Upload foto keluhan"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </label>
            {gambar && (
              <img
                src={gambar}
                alt="Preview Keluhan"
                className="mt-2.5 h-36 w-full object-cover rounded-xl border-2 border-[#18191F]"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#F95A2C] text-[#FFFFFF] text-sm font-black brutal-btn"
          >
            {submitting ? "Mengirim Laporan..." : "Kirim Laporan ke Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LaporKamarPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FFF4F1]" />}>
      <LaporKamarContent />
    </Suspense>
  );
}
