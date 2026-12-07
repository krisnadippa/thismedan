import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOSTMEDAN — Hunian Kost Kota Medan",
  description:
    "Temukan kamar kost nyaman, bersih, dan siap huni di Kota Medan dengan ketersediaan real-time.",
  openGraph: {
    title: "KOSTMEDAN — Hunian Kost Kota Medan",
    description:
      "Temukan kamar kost nyaman, bersih, dan siap huni di Kota Medan dengan ketersediaan real-time.",
    type: "website",
  },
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
