"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { formatRupiah, Property } from "@/lib/types";
import { compressImage } from "@/lib/image";
import {
  IconBed,
  IconBuilding,
  IconChevronLeft,
  IconChevronRight,
  IconMapPin,
  IconPhone,
  IconPlus,
  IconUpload,
} from "./Icons";

interface PropertiesViewProps {
  searchQuery: string;
  onOpenRooms: (propertyId: string) => void;
}

export function PropertiesView({
  searchQuery,
  onOpenRooms,
}: PropertiesViewProps) {
  const {
    properties,
    rooms,
    tenants,
    isSyncing,
    addProperty,
    updateProperty,
    deleteProperty,
  } = useStore();

  const [formMode, setFormMode] = useState<"none" | "add" | "edit">("none");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteProp, setConfirmDeleteProp] = useState<Property | null>(
    null
  );
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name">("newest");

  const [propNama, setPropNama] = useState("");
  const [propAlamat, setPropAlamat] = useState("");
  const [propAdmin, setPropAdmin] = useState("");
  const [propNoAdmin, setPropNoAdmin] = useState("");
  const [propGambar, setPropGambar] = useState("");
  const [propMapsUrl, setPropMapsUrl] = useState("");

  const openAdd = () => {
    setEditingId(null);
    setPropNama("");
    setPropAlamat("");
    setPropAdmin("");
    setPropNoAdmin("");
    setPropGambar("");
    setPropMapsUrl("");
    setFormMode("add");
  };

  const openEdit = (prop: Property) => {
    setEditingId(prop.id);
    setPropNama(prop.nama);
    setPropAlamat(prop.alamat);
    setPropAdmin(prop.namaAdmin);
    setPropNoAdmin(prop.nomorAdmin);
    setPropGambar(prop.gambar);
    setPropMapsUrl(prop.mapsUrl || "");
    setFormMode("edit");
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 800, 0.72);
      setPropGambar(compressed);
    } catch {
      // Abaikan jika gagal membaca gambar
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propNama.trim() || !propAlamat.trim() || isSyncing) return;
    const payload = {
      nama: propNama.trim(),
      alamat: propAlamat.trim(),
      namaAdmin: propAdmin.trim() || "Admin Kost",
      nomorAdmin: propNoAdmin.trim() || "-",
      gambar: propGambar,
      mapsUrl: propMapsUrl.trim(),
    };
    if (formMode === "edit" && editingId) {
      await updateProperty(editingId, payload);
    } else {
      await addProperty(payload);
    }
    setFormMode("none");
  };

  const filteredProperties = properties
    .filter(
      (p) =>
        p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.alamat.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "newest") return b.id.localeCompare(a.id);
      if (sortBy === "oldest") return a.id.localeCompare(b.id);
      return a.nama.localeCompare(b.nama, "id", { sensitivity: "base" });
    });

  // FULL PAGE: Add / Edit Property
  if (formMode !== "none") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFormMode("none")}
            className="px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn flex items-center gap-1.5"
          >
            <IconChevronLeft size={16} /> Kembali
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {formMode === "edit" ? "Edit Properti Kost" : "Tambah Properti Kost"}
            </h1>
            <p className="text-xs sm:text-sm text-[#555555]">
              Lengkapi data properti kos, alamat, dan kontak admin.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="brutal-card p-6 sm:p-8 space-y-5 w-full"
        >
          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Nama Properti *
            </label>
            <input
              required
              type="text"
              value={propNama}
              onChange={(e) => setPropNama(e.target.value)}
              placeholder="Contoh: Kost Medan Iskandar Muda"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Alamat Lengkap *
            </label>
            <textarea
              required
              rows={3}
              value={propAlamat}
              onChange={(e) => setPropAlamat(e.target.value)}
              placeholder="Jl. Iskandar Muda No. 10, Medan"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Nama Admin
              </label>
              <input
                type="text"
                value={propAdmin}
                onChange={(e) => setPropAdmin(e.target.value)}
                placeholder="Nama penjaga/admin"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5">
                Nomor Admin (WA)
              </label>
              <input
                type="text"
                value={propNoAdmin}
                onChange={(e) => setPropNoAdmin(e.target.value)}
                placeholder="0812-xxxx-xxxx"
                className="w-full px-4 py-2.5 text-sm brutal-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Link Google Maps (Opsional)
            </label>
            <input
              type="url"
              value={propMapsUrl}
              onChange={(e) => setPropMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full px-4 py-2.5 text-sm brutal-input font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Gambar Properti
            </label>
            <label className="flex items-center gap-3 px-4 py-4 bg-[#FFF4CC] border-2 border-dashed border-[#18191F] rounded-xl cursor-pointer text-xs font-bold">
              <IconUpload size={18} />
              <span>
                {propGambar
                  ? "Gambar dipilih (klik untuk ganti)"
                  : "Upload foto properti"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </label>
            {propGambar && (
              <img
                src={propGambar}
                alt="Preview"
                className="mt-3 h-40 w-full object-cover rounded-xl border-2 border-[#18191F]"
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t-2 border-[#18191F]">
            <button
              type="button"
              onClick={() => setFormMode("none")}
              className="px-5 py-2.5 bg-[#FFFFFF] text-xs font-bold brutal-btn"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSyncing}
              className="px-6 py-2.5 bg-[#FFBD12] text-xs font-black brutal-btn disabled:opacity-60"
            >
              {isSyncing
                ? "Menyimpan..."
                : formMode === "edit"
                ? "Simpan Perubahan"
                : "Simpan Properti"}
            </button>
          </div>
        </form>

        {/* Daftar Kamar di Properti ini (saat Edit) */}
        {formMode === "edit" && editingId && (
          <div className="brutal-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-[#18191F]">
              <div>
                <h2 className="text-lg font-black">Daftar Kamar</h2>
                <p className="text-xs text-[#555555]">
                  Kamar yang terdaftar pada properti ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenRooms(editingId)}
                className="px-4 py-2 bg-[#00C6AE] text-[#18191F] text-xs font-black brutal-btn flex items-center gap-1.5 self-start sm:self-auto"
              >
                Kelola di Halaman Kamar <IconChevronRight size={14} />
              </button>
            </div>

            {(() => {
              const propRooms = rooms.filter((r) => r.propertyId === editingId);
              if (propRooms.length === 0) {
                return (
                  <div className="py-8 text-center border-2 border-dashed border-[#18191F] rounded-xl bg-[#FFF4F1] space-y-3">
                    <p className="text-sm font-bold">
                      Belum ada kamar di properti ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenRooms(editingId)}
                      className="px-4 py-2 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn inline-flex items-center gap-1.5"
                    >
                      <IconPlus size={14} /> Buat Kamar Sekarang
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {propRooms.map((room) => {
                    const occupant = tenants.find((t) => t.roomId === room.id);
                    return (
                      <div
                        key={room.id}
                        className="p-3.5 bg-[#FFF4F1] border-2 border-[#18191F] rounded-xl flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <IconBed size={18} />
                          <div>
                            <div className="font-mono font-black text-sm">
                              Kamar {room.nomorKamar}
                            </div>
                            <div className="text-xs font-mono text-[#555555]">
                              {formatRupiah(room.hargaBulanan)}/bln
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 border border-[#18191F] rounded-full ${
                            occupant ? "bg-[#00C6AE]" : "bg-[#FFBD12]"
                          }`}
                        >
                          {occupant ? "TERISI" : "TERSEDIA"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Properti Kost</h1>
          <p className="text-sm text-[#444444]">
            Kelola daftar properti kos, alamat, dan admin penanggung jawab.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "newest" | "oldest" | "name")
            }
            className="px-3 py-2 text-xs font-bold brutal-input"
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="name">Nama A-Z</option>
          </select>
          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-2.5 bg-[#FFBD12] text-[#18191F] text-sm font-black brutal-btn flex items-center gap-2"
          >
            <IconPlus size={16} /> Tambah Properti
          </button>
        </div>
      </div>

      {filteredProperties.length === 0 ? (
        <div className="brutal-card p-10 text-center font-bold">
          Belum ada properti ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProperties.map((prop) => {
            const propRooms = rooms.filter((r) => r.propertyId === prop.id);
            const occupiedRoomCount = new Set(
              tenants
                .filter((t) => t.propertyId === prop.id)
                .map((t) => t.roomId)
            ).size;

            return (
              <div
                key={prop.id}
                className="brutal-card overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-36 bg-[#00C6AE] border-b-2 border-[#18191F] relative overflow-hidden flex items-center justify-center">
                    {prop.gambar ? (
                      <img
                        src={prop.gambar}
                        alt={prop.nama}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[#18191F]/70">
                        <IconBuilding size={28} />
                        <span className="text-[11px] font-mono font-bold uppercase">
                          Foto Properti
                        </span>
                      </div>
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 bg-[#18191F] text-[#FFFFFF] text-[11px] font-mono font-bold rounded-full">
                      {occupiedRoomCount}/{propRooms.length} Terisi
                    </span>
                  </div>

                  <div className="p-4">
                    <h3 className="font-black text-lg">{prop.nama}</h3>
                    <p className="text-xs flex items-start gap-1.5 mt-1.5 text-[#333333]">
                      <IconMapPin size={14} className="shrink-0 mt-0.5" />
                      <span>{prop.alamat}</span>
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-[#18191F]/20 flex items-center justify-between text-xs font-mono">
                      <span className="font-bold">Admin: {prop.namaAdmin}</span>
                      <span className="flex items-center gap-1">
                        <IconPhone size={12} /> {prop.nomorAdmin}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(prop)}
                    className="flex-1 py-2 bg-[#FFF4CC] text-xs font-black brutal-btn"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteProp(prop)}
                    className="flex-1 py-2 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Konfirmasi Hapus Properti */}
      {confirmDeleteProp && (() => {
        const propRoomCount = rooms.filter(
          (r) => r.propertyId === confirmDeleteProp.id
        ).length;
        const propTenantCount = tenants.filter(
          (t) => t.propertyId === confirmDeleteProp.id
        ).length;

        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-[#FFF4F1] border-2 border-[#18191F] rounded-2xl shadow-[0px_6px_0px_#18191F] w-full max-w-md p-6 space-y-4">
              <h3 className="text-lg font-black">Konfirmasi Hapus Properti</h3>
              <p className="text-sm text-[#333333]">
                Yakin ingin menghapus properti{" "}
                <span className="font-black">{confirmDeleteProp.nama}</span>?
              </p>
              <div className="p-3 bg-[#FFBD12] border-2 border-[#18191F] rounded-xl text-xs font-bold">
                Peringatan: Menghapus properti ini akan otomatis menghapus{" "}
                <span className="font-black">{propRoomCount} kamar</span> dan{" "}
                <span className="font-black">{propTenantCount} penghuni</span>{" "}
                yang terdaftar di dalamnya.
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteProp(null)}
                  className="px-4 py-2 bg-[#FFFFFF] text-xs font-bold brutal-btn"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProperty(confirmDeleteProp.id);
                    setConfirmDeleteProp(null);
                  }}
                  className="px-4 py-2 bg-[#F95A2C] text-[#FFFFFF] text-xs font-black brutal-btn"
                >
                  Ya, Hapus Properti
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
