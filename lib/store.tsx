"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  addMonthsToDate,
  addYearsToDate,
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
}

interface StoreContextValue extends AppState {
  addProperty: (prop: Omit<Property, "id" | "createdAt">) => void;
  updateProperty: (id: string, prop: Omit<Property, "id" | "createdAt">) => void;
  deleteProperty: (id: string) => void;
  addRoom: (room: Omit<Room, "id">) => void;
  updateRoom: (id: string, room: Omit<Room, "id">) => void;
  deleteRoom: (id: string) => void;
  addTenant: (
    tenant: Omit<Tenant, "id" | "jatuhTempoBerikutnya">,
    durasi?: number,
    metodePembayaran?: PaymentMethod,
    buktiBayar?: string
  ) => void;
  markTenantPaid: (
    tenantId: string,
    months?: number,
    metodePembayaran?: PaymentMethod,
    buktiBayar?: string
  ) => void;
  removeTenant: (tenantId: string) => void;
  addReport: (report: Omit<TenantReport, "id" | "status">) => void;
  updateReportStatus: (reportId: string, status: ReportStatus) => void;
  deleteReport: (reportId: string) => void;
  addTransaction: (tx: Omit<FinanceTransaction, "id">) => void;
  deleteTransaction: (txId: string) => void;
}

const INITIAL_DATA: AppState = {
  properties: [],
  rooms: [],
  tenants: [],
  reports: [],
  transactions: [],
};

const StoreContext = createContext<StoreContextValue | null>(null);

async function syncMutation(action: string, payload: unknown) {
  try {
    await fetch("/api/mutate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
  } catch {
    // Ignore network errors in optimistic mode
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_DATA);

  useEffect(() => {
    let active = true;
    fetch("/api/state")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.properties)) {
          setState(data);
        }
      })
      .catch(() => {
        // Fallback to empty state
      });
    return () => {
      active = false;
    };
  }, []);

  const addProperty = (prop: Omit<Property, "id" | "createdAt">) => {
    const newProp: Property = {
      ...prop,
      id: `prop-${Date.now()}`,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setState((prev) => ({ ...prev, properties: [newProp, ...prev.properties] }));
    syncMutation("addProperty", newProp);
  };

  const updateProperty = (
    id: string,
    prop: Omit<Property, "id" | "createdAt">
  ) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.map((p) =>
        p.id === id ? { ...p, ...prop } : p
      ),
    }));
    syncMutation("updateProperty", { id, ...prop });
  };

  const deleteProperty = (id: string) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.filter((p) => p.id !== id),
      rooms: prev.rooms.filter((r) => r.propertyId !== id),
      tenants: prev.tenants.filter((t) => t.propertyId !== id),
      reports: prev.reports.filter((r) => r.propertyId !== id),
    }));
    syncMutation("deleteProperty", { id });
  };

  const addRoom = (room: Omit<Room, "id">) => {
    const newRoom: Room = {
      ...room,
      id: `room-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
    syncMutation("addRoom", newRoom);
  };

  const updateRoom = (id: string, room: Omit<Room, "id">) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === id ? { ...r, ...room } : r)),
    }));
    syncMutation("updateRoom", { id, ...room });
  };

  const deleteRoom = (id: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== id),
      tenants: prev.tenants.filter((t) => t.roomId !== id),
    }));
    syncMutation("deleteRoom", { id });
  };

  const addTenant = (
    tenant: Omit<Tenant, "id" | "jatuhTempoBerikutnya">,
    durasi = 1,
    metodePembayaran: PaymentMethod = "Cash",
    buktiBayar?: string
  ) => {
    const durasiCount = Math.max(1, durasi);
    const nextDue =
      tenant.tipeSewa === "bulanan"
        ? addMonthsToDate(tenant.tanggalMasuk, durasiCount)
        : addYearsToDate(tenant.tanggalMasuk, durasiCount);

    const newTenant: Tenant = {
      ...tenant,
      id: `ten-${Date.now()}`,
      jatuhTempoBerikutnya: nextDue,
    };

    const room = state.rooms.find((r) => r.id === tenant.roomId);
    const amount = room
      ? tenant.tipeSewa === "bulanan"
        ? room.hargaBulanan * durasiCount
        : room.hargaTahunan * durasiCount
      : 0;

    const newTx: FinanceTransaction | null =
      amount > 0
        ? {
            id: `tx-${Date.now()}`,
            propertyId: tenant.propertyId,
            tanggal: tenant.tanggalMasuk,
            tipe: "pemasukan",
            kategori: "Sewa Kamar",
            deskripsi: `[${metodePembayaran}] Sewa ${durasiCount} ${
              tenant.tipeSewa === "bulanan" ? "bulan" : "tahun"
            } kamar ${room?.nomorKamar ?? ""} (${tenant.nama})${
              buktiBayar ? " [Bukti Terlampir]" : ""
            }`,
            jumlah: amount,
          }
        : null;

    setState((prev) => ({
      ...prev,
      tenants: [newTenant, ...prev.tenants],
      transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions,
    }));
    syncMutation("addTenant", { tenant: newTenant, transaction: newTx });
  };

  const markTenantPaid = (
    tenantId: string,
    months = 1,
    metodePembayaran: PaymentMethod = "Cash",
    buktiBayar?: string
  ) => {
    const tenant = state.tenants.find((t) => t.id === tenantId);
    if (!tenant) return;

    const room = state.rooms.find((r) => r.id === tenant.roomId);
    const durasiBulan = Math.max(1, months);
    const amount = room
      ? tenant.tipeSewa === "bulanan"
        ? room.hargaBulanan * durasiBulan
        : room.hargaTahunan * durasiBulan
      : 0;

    const nextDue =
      tenant.tipeSewa === "bulanan"
        ? addMonthsToDate(tenant.jatuhTempoBerikutnya, durasiBulan)
        : addYearsToDate(tenant.jatuhTempoBerikutnya, durasiBulan);

    const today = new Date().toISOString().split("T")[0];
    const newTx: FinanceTransaction | null =
      amount > 0
        ? {
            id: `tx-${Date.now()}`,
            propertyId: tenant.propertyId,
            tanggal: today,
            tipe: "pemasukan",
            kategori: "Sewa Kamar",
            deskripsi: `[${metodePembayaran}] Perpanjangan ${durasiBulan} ${
              tenant.tipeSewa === "bulanan" ? "bulan" : "tahun"
            } ${room?.nomorKamar ?? ""} (${tenant.nama})${
              buktiBayar ? " [Bukti Terlampir]" : ""
            }`,
            jumlah: amount,
          }
        : null;

    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId ? { ...t, jatuhTempoBerikutnya: nextDue } : t
      ),
      transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions,
    }));
    syncMutation("markTenantPaid", {
      tenantId,
      nextDue,
      transaction: newTx,
    });
  };

  const removeTenant = (tenantId: string) => {
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.filter((t) => t.id !== tenantId),
    }));
    syncMutation("removeTenant", { id: tenantId });
  };

  const addReport = (report: Omit<TenantReport, "id" | "status">) => {
    const newReport: TenantReport = {
      ...report,
      id: `rep-${Date.now()}`,
      status: "Baru",
    };
    setState((prev) => ({ ...prev, reports: [newReport, ...prev.reports] }));
    syncMutation("addReport", newReport);
  };

  const updateReportStatus = (reportId: string, status: ReportStatus) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, status } : r
      ),
    }));
    syncMutation("updateReportStatus", { id: reportId, status });
  };

  const deleteReport = (reportId: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.filter((r) => r.id !== reportId),
    }));
    syncMutation("deleteReport", { id: reportId });
  };

  const addTransaction = (tx: Omit<FinanceTransaction, "id">) => {
    const newTx: FinanceTransaction = {
      ...tx,
      id: `tx-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    syncMutation("addTransaction", newTx);
  };

  const deleteTransaction = (txId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
    syncMutation("deleteTransaction", { id: txId });
  };

  return (
    <StoreContext.Provider
      value={{
        ...state,
        addProperty,
        updateProperty,
        deleteProperty,
        addRoom,
        updateRoom,
        deleteRoom,
        addTenant,
        markTenantPaid,
        removeTenant,
        addReport,
        updateReportStatus,
        deleteReport,
        addTransaction,
        deleteTransaction,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
