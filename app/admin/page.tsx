"use client";

import React, { Suspense, useState } from "react";
import { StoreProvider } from "@/lib/store";
import { AdminShell, NavTab } from "@/components/AdminShell";
import { DashboardView } from "@/components/DashboardView";
import { PropertiesView } from "@/components/PropertiesView";
import { RoomsView } from "@/components/RoomsView";
import { TenantsView } from "@/components/TenantsView";
import { BillingView } from "@/components/BillingView";
import { ReportsView } from "@/components/ReportsView";
import { FinanceView } from "@/components/FinanceView";
import { SettingsView } from "@/components/SettingsView";

function AdminApp() {
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [roomPropFilter, setRoomPropFilter] = useState<string>("all");
  const [billingFilter, setBillingFilter] = useState<"all" | "due" | "safe">(
    "all"
  );

  const handleOpenRoomsForProperty = (propertyId: string) => {
    setRoomPropFilter(propertyId);
    setActiveTab("kamar");
  };

  const handleOpenDueBilling = () => {
    setBillingFilter("due");
    setActiveTab("penagihan");
  };

  return (
    <StoreProvider>
      <AdminShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === "penagihan") setBillingFilter("all");
          setActiveTab(tab);
        }}
        onOpenDueBilling={handleOpenDueBilling}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      >
        {activeTab === "dashboard" && (
          <DashboardView onNavigate={setActiveTab} />
        )}
        {activeTab === "properti" && (
          <PropertiesView
            searchQuery={searchQuery}
            onOpenRooms={handleOpenRoomsForProperty}
          />
        )}
        {activeTab === "kamar" && (
          <RoomsView
            searchQuery={searchQuery}
            initialFilterProp={roomPropFilter}
          />
        )}
        {activeTab === "penghuni" && (
          <TenantsView searchQuery={searchQuery} />
        )}
        {activeTab === "penagihan" && (
          <BillingView
            searchQuery={searchQuery}
            initialFilterStatus={billingFilter}
          />
        )}
        {activeTab === "laporan" && (
          <ReportsView searchQuery={searchQuery} />
        )}
        {activeTab === "keuangan" && <FinanceView />}
        {activeTab === "pengaturan" && <SettingsView />}
      </AdminShell>
    </StoreProvider>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FFF4F1]" />}>
      <AdminApp />
    </Suspense>
  );
}
