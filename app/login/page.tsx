"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconBuilding, IconChevronLeft } from "@/components/Icons";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF4F1] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] text-xs font-black brutal-btn"
        >
          <IconChevronLeft size={15} /> Kembali ke Landing Page
        </Link>

        <div className="brutal-card p-6 bg-[#FFBD12] flex items-center gap-4">
          <div className="w-12 h-12 bg-[#FFFFFF] border-2 border-[#18191F] rounded-xl shadow-[0px_3px_0px_#18191F] flex items-center justify-center shrink-0">
            <IconBuilding size={24} />
          </div>
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider">
              Panel Admin
            </span>
            <h1 className="text-2xl font-black tracking-tight">KOSTMEDAN</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="brutal-card p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-black">Masuk ke Dashboard</h2>
            <p className="text-xs text-[#555555] mt-1">
              Masukkan username dan password admin untuk melanjutkan.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-[#F95A2C] text-[#FFFFFF] border-2 border-[#18191F] rounded-xl text-xs font-bold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Username
            </label>
            <input
              required
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5">
              Password
            </label>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 text-sm brutal-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#F95A2C] text-[#FFFFFF] text-sm font-black brutal-btn"
          >
            {loading ? "Memverifikasi..." : "Masuk Sekarang"}
          </button>
        </form>
      </div>
    </div>
  );
}
