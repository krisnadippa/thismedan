"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  addMonthsToDate,
  addYearsToDate,
  BillingSettings,
  FinanceTransaction,
  PaymentMethod,
  Property,
  ReportStatus,
  Room,
  Tenant,
  TenantReport,
} from "./types";

interface AppState {
  properties: Property[];
  rooms: Room[];
  tenants: Tenant[];
  reports: TenantReport[];
  transactions: FinanceTransaction[];
  billingSettings: BillingSettings;
}

interface StoreContextValue extends AppState {
  isSyncing: boolean;
  addProperty: (prop: Omit<Property, "id" | "createdAt">) => Promise<boolean>;
  updateProperty: (id: string, prop: Omit<Property, "id" | "createdAt">) => void;
  deleteProperty: (id: string) => void;
  addRoom: (room: Omit<Room, "id">) => void;
  updateRoom: (id: string, room: Omit<Room, "id">) => void;
  deleteRoom: (id: string) => void;
  addTenant: (
    tenant: Omit<Tenant, "id" | "jatuhTempoBerikutnya">,
    durasi?: number,
    metodePembayaran?: PaymentMethod,
    buktiBayar?: string,
    tanggalBayar?: string,
    overrideNextDue?: string,
    customInitialAmount?: number
  ) => void;
  markTenantPaid: (
    tenantId: string,
    months?: number,
    metodePembayaran?: PaymentMethod,
    tanggalBayar?: string,
    buktiBayar?: string,
    customAmount?: number,
    isPartial?: boolean
  ) => void;
  updateBillingSettings: (settings: BillingSettings) => void;
  updateTenant: (
    id: string,
    data: Pick<Tenant, "nama" | "noHp" | "catatan" | "fotoKtp"> & {
      tanggalMasuk?: string;
      jatuhTempoBerikutnya?: string;
    }
  ) => void;
  removeTenant: (tenantId: string) => void;
  addReport: (report: Omit<TenantReport, "id" | "status">) => void;
  updateReportStatus: (reportId: string, status: ReportStatus) => void;
  deleteReport: (reportId: string) => void;
  addTransaction: (tx: Omit<FinanceTransaction, "id">) => Promise<boolean>;
  updateTransaction: (id: string, tx: Omit<FinanceTransaction, "id">) => Promise<boolean>;
  deleteTransaction: (txId: string) => Promise<boolean>;
}

const INITIAL_DATA: AppState = {
  properties: [],
  rooms: [],
  tenants: [],
  reports: [],
  transactions: [],
  billingSettings: {
    dueDay: 1,
    reminderDays: [1, 5, 10],
  },
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_DATA);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3000);
  };

  async function syncMutation(
    action: string,
    payload: unknown,
    successMsg?: string
  ): Promise<boolean> {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/mutate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      if (res.ok) {
        if (successMsg) showToast(successMsg, "success");
        return true;
      } else {
        showToast("Gagal menyimpan perubahan ke database.", "error");
        return false;
      }
    } catch {
      showToast("Koneksi bermasalah saat menyimpan.", "error");
      return false;
    } finally {
      setIsSyncing(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/state", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = "/login";
          return null;
        }
        if (!res.ok) {
          showToast("Gagal memuat data dari database.", "error");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (active && data && Array.isArray(data.properties)) {
          setState(data);
        }
      })
      .catch(() => {
        if (active) showToast("Koneksi ke server gagal.", "error");
      });
    return () => {
      active = false;
    };
  }, []);

  const addProperty = async (prop: Omit<Property, "id" | "createdAt">) => {
    const newProp: Property = {
      ...prop,
      id: `prop-${Date.now()}`,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setState((prev) => ({ ...prev, properties: [newProp, ...prev.properties] }));
    return syncMutation("addProperty", newProp, "Properti berhasil ditambahkan");
  };

  const updateProperty = async (
    id: string,
    prop: Omit<Property, "id" | "createdAt">
  ) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.map((p) =>
        p.id === id ? { ...p, ...prop } : p
      ),
    }));
    return syncMutation("updateProperty", { id, ...prop }, "Properti berhasil diperbarui");
  };

  const deleteProperty = async (id: string) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.filter((p) => p.id !== id),
      rooms: prev.rooms.filter((r) => r.propertyId !== id),
      tenants: prev.tenants.filter((t) => t.propertyId !== id),
      reports: prev.reports.filter((r) => r.propertyId !== id),
    }));
    return syncMutation("deleteProperty", { id }, "Properti berhasil dihapus");
  };

  const addRoom = async (room: Omit<Room, "id">) => {
    const newRoom: Room = {
      ...room,
      id: `room-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
    return syncMutation("addRoom", newRoom, "Kamar berhasil ditambahkan");
  };

  const updateRoom = async (id: string, room: Omit<Room, "id">) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === id ? { ...r, ...room } : r)),
    }));
    return syncMutation("updateRoom", { id, ...room }, "Kamar berhasil diperbarui");
  };

  const deleteRoom = async (id: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== id),
      tenants: prev.tenants.filter((t) => t.roomId !== id),
    }));
    return syncMutation("deleteRoom", { id }, "Kamar berhasil dihapus");
  };

  const addTenant = (
    tenant: Omit<Tenant, "id" | "jatuhTempoBerikutnya">,
    durasi = 1,
    metodePembayaran: PaymentMethod = "Cash",
    buktiBayar?: string,
    tanggalBayar?: string,
    overrideNextDue?: string,
    customInitialAmount?: number
  ) => {
    const durasiCount = Math.max(0, durasi);
    const dueDay = state.billingSettings?.dueDay || 1;
    const nextDue =
      overrideNextDue ||
      (tenant.tipeSewa === "bulanan"
        ? addMonthsToDate(tenant.tanggalMasuk, Math.max(1, durasiCount), dueDay)
        : addYearsToDate(tenant.tanggalMasuk, Math.max(1, durasiCount)));

    const newTenant: Tenant = {
      ...tenant,
      id: `ten-${Date.now()}`,
      jatuhTempoBerikutnya: nextDue,
    };

    const room = state.rooms.find((r) => r.id === tenant.roomId);
    const amount =
      typeof customInitialAmount === "number" && customInitialAmount > 0
        ? customInitialAmount
        : room
        ? tenant.tipeSewa === "bulanan"
          ? room.hargaBulanan * durasiCount
          : room.hargaTahunan * durasiCount
        : 0;

    const newTx: FinanceTransaction | null =
      amount > 0
        ? {
            id: `tx-${Date.now()}`,
            propertyId: tenant.propertyId,
            tanggal: tanggalBayar || tenant.tanggalMasuk,
            tipe: "pemasukan",
            kategori: "Sewa Kamar",
            deskripsi: `[${metodePembayaran}] Sewa ${durasiCount} ${
              tenant.tipeSewa === "bulanan" ? "bulan" : "tahun"
            } kamar ${room?.nomorKamar ?? ""} (${tenant.nama})${
              buktiBayar ? " [Bukti Terlampir]" : ""
            }`,
            jumlah: amount,
            buktiBayar: buktiBayar || undefined,
          }
        : null;

    setState((prev) => ({
      ...prev,
      tenants: [newTenant, ...prev.tenants],
      transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions,
    }));
    syncMutation(
      "addTenant",
      { tenant: newTenant, transaction: newTx },
      "Penghuni berhasil ditambahkan"
    );
  };

  const markTenantPaid = (
    tenantId: string,
    months = 1,
    metodePembayaran: PaymentMethod = "Cash",
    tanggalBayar?: string,
    buktiBayar?: string,
    customAmount?: number,
    isPartial?: boolean
  ) => {
    const tenant = state.tenants.find((t) => t.id === tenantId);
    if (!tenant) return;

    const room = state.rooms.find((r) => r.id === tenant.roomId);
    const durasiBulan = Math.max(1, months);
    const dueDay = state.billingSettings?.dueDay || 1;
    const defaultAmount = room
      ? tenant.tipeSewa === "bulanan"
        ? room.hargaBulanan * durasiBulan
        : room.hargaTahunan * durasiBulan
      : 0;
    const amount = customAmount !== undefined ? customAmount : defaultAmount;

    const nextDue = isPartial
      ? tenant.jatuhTempoBerikutnya
      : tenant.tipeSewa === "bulanan"
      ? addMonthsToDate(tenant.jatuhTempoBerikutnya, durasiBulan, dueDay)
      : addYearsToDate(tenant.jatuhTempoBerikutnya, durasiBulan);

    const payDate = tanggalBayar || new Date().toISOString().split("T")[0];
    const newTx: FinanceTransaction | null =
      amount > 0
        ? {
            id: `tx-${Date.now()}`,
            propertyId: tenant.propertyId,
            tanggal: payDate,
            tipe: "pemasukan",
            kategori: "Sewa Kamar",
            deskripsi: isPartial
              ? `[${metodePembayaran}] Cicilan / Bayar Sebagian ${
                  room?.nomorKamar ?? ""
                } (${tenant.nama})${buktiBayar ? " [Bukti Terlampir]" : ""}`
              : `[${metodePembayaran}] Perpanjangan ${durasiBulan} ${
                  tenant.tipeSewa === "bulanan" ? "bulan" : "tahun"
                } ${room?.nomorKamar ?? ""} (${tenant.nama})${
                  buktiBayar ? " [Bukti Terlampir]" : ""
                }`,
            jumlah: amount,
            buktiBayar: buktiBayar || undefined,
          }
        : null;

    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId || t.roomId === tenant.roomId
          ? { ...t, jatuhTempoBerikutnya: nextDue }
          : t
      ),
      transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions,
    }));
    syncMutation(
      "markTenantPaid",
      {
        tenantId,
        roomId: tenant.roomId,
        nextDue,
        transaction: newTx,
      },
      "Pembayaran lunas & masa sewa diperpanjang"
    );
  };

  const updateTenant = (
    id: string,
    data: Pick<Tenant, "nama" | "noHp" | "catatan" | "fotoKtp"> & {
      tanggalMasuk?: string;
      jatuhTempoBerikutnya?: string;
    }
  ) => {
    const target = state.tenants.find((t) => t.id === id);
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => {
        if (t.id === id) return { ...t, ...data };
        if (
          target &&
          t.roomId === target.roomId &&
          (data.tanggalMasuk || data.jatuhTempoBerikutnya)
        ) {
          return {
            ...t,
            tanggalMasuk: data.tanggalMasuk || t.tanggalMasuk,
            jatuhTempoBerikutnya:
              data.jatuhTempoBerikutnya || t.jatuhTempoBerikutnya,
          };
        }
        return t;
      }),
    }));
    syncMutation(
      "updateTenant",
      { id, roomId: target?.roomId, ...data },
      "Data penghuni berhasil diperbarui"
    );
  };

  const removeTenant = (tenantId: string) => {
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.filter((t) => t.id !== tenantId),
    }));
    syncMutation("removeTenant", { id: tenantId }, "Penghuni berhasil di-checkout");
  };

  const addReport = (report: Omit<TenantReport, "id" | "status">) => {
    const newReport: TenantReport = {
      ...report,
      id: `rep-${Date.now()}`,
      status: "Baru",
    };
    setState((prev) => ({ ...prev, reports: [newReport, ...prev.reports] }));
    syncMutation("addReport", newReport, "Laporan berhasil dicatat");
  };

  const updateReportStatus = (reportId: string, status: ReportStatus) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, status } : r
      ),
    }));
    syncMutation(
      "updateReportStatus",
      { id: reportId, status },
      "Status laporan diperbarui"
    );
  };

  const deleteReport = (reportId: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.filter((r) => r.id !== reportId),
    }));
    syncMutation("deleteReport", { id: reportId });
  };

  const addTransaction = async (tx: Omit<FinanceTransaction, "id">) => {
    const newTx: FinanceTransaction = {
      ...tx,
      id: `tx-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    return syncMutation("addTransaction", newTx, "Transaksi berhasil dicatat");
  };

  const updateTransaction = async (
    id: string,
    tx: Omit<FinanceTransaction, "id">
  ) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === id ? { ...t, ...tx } : t
      ),
    }));
    return syncMutation(
      "updateTransaction",
      { id, ...tx },
      "Transaksi berhasil diperbarui"
    );
  };

  const deleteTransaction = async (txId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
    return syncMutation("deleteTransaction", { id: txId }, "Transaksi berhasil dihapus");
  };

  const updateBillingSettings = (settings: BillingSettings) => {
    setState((prev) => ({ ...prev, billingSettings: settings }));
    syncMutation(
      "updateBillingSettings",
      settings,
      "Pengaturan penagihan berhasil disimpan"
    );
  };

    return (
    <StoreContext.Provider
      value={{
        ...state,
        isSyncing,
        addProperty,
        updateProperty,
        deleteProperty,
        addRoom,
        updateRoom,
        deleteRoom,
        addTenant,
        markTenantPaid,
        updateTenant,
        removeTenant,
        addReport,
        updateReportStatus,
        deleteReport,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        updateBillingSettings,
      }}
    >
      {children}

      {/* Global Loading Pill */}
      {isSyncing && (
        <div className="fixed top-20 right-4 z-50 px-4 py-2 bg-[#FFBD12] border-2 border-[#18191F] rounded-xl shadow-[0px_3px_0px_#18191F] text-xs font-mono font-black flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#18191F] animate-ping" />
          Menyimpan...
        </div>
      )}

      {/* Global Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-3 border-2 border-[#18191F] rounded-xl shadow-[0px_4px_0px_#18191F] text-xs font-black ${
            toast.type === "success"
              ? "bg-[#00C6AE] text-[#18191F]"
              : "bg-[#F95A2C] text-[#FFFFFF]"
          }`}
        >
          {toast.message}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
