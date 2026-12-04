import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOSTMEDAN — Admin Dashboard",
  description: "Sistem manajemen properti kos, kamar, penghuni, laporan, dan keuangan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FFFDF7] text-[#111111]">
        {children}
      </body>
    </html>
  );
}
