import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const sql = getDb();

    const [properties, rooms, tenants, reports, transactions] =
      await Promise.all([
        sql`SELECT id, nama, alamat, nama_admin AS "namaAdmin", nomor_admin AS "nomorAdmin", gambar, created_at::text AS "createdAt" FROM properties ORDER BY created_at DESC`,
        sql`SELECT id, property_id AS "propertyId", nomor_kamar AS "nomorKamar", harga_bulanan AS "hargaBulanan", harga_tahunan AS "hargaTahunan", fasilitas, gambar FROM rooms`,
        sql`SELECT id, property_id AS "propertyId", room_id AS "roomId", nama, no_hp AS "noHp", tipe_sewa AS "tipeSewa", tanggal_masuk::text AS "tanggalMasuk", jatuh_tempo_berikutnya::text AS "jatuhTempoBerikutnya", catatan FROM tenants`,
        sql`SELECT id, property_id AS "propertyId", room_id AS "roomId", nama_penghuni AS "namaPenghuni", kategori, judul, deskripsi, tanggal::text AS "tanggal", status, gambar FROM tenant_reports ORDER BY tanggal DESC`,
        sql`SELECT id, property_id AS "propertyId", tanggal::text AS "tanggal", tipe, kategori, deskripsi, jumlah FROM finance_transactions ORDER BY tanggal DESC`,
      ]);

    return NextResponse.json({
      properties,
      rooms,
      tenants,
      reports,
      transactions,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
