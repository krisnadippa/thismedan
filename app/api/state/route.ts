import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const sql = getDb();

    const [properties, rooms, tenants, reports, transactions] =
      await Promise.all([
        sql`SELECT id, nama, alamat, nama_admin AS "namaAdmin", nomor_admin AS "nomorAdmin", gambar, maps_url AS "mapsUrl", created_at::text AS "createdAt" FROM properties ORDER BY created_at DESC`,
        sql`SELECT id, property_id AS "propertyId", nomor_kamar AS "nomorKamar", harga_bulanan AS "hargaBulanan", harga_tahunan AS "hargaTahunan", fasilitas, gambar FROM rooms`,
        sql`SELECT id, property_id AS "propertyId", room_id AS "roomId", nama, no_hp AS "noHp", tipe_sewa AS "tipeSewa", tanggal_masuk::text AS "tanggalMasuk", jatuh_tempo_berikutnya::text AS "jatuhTempoBerikutnya", catatan, (foto_ktp IS NOT NULL AND foto_ktp <> '') AS "hasKtp" FROM tenants`,
        sql`SELECT id, property_id AS "propertyId", room_id AS "roomId", nama_penghuni AS "namaPenghuni", kategori, judul, deskripsi, tanggal::text AS "tanggal", status, gambar FROM tenant_reports ORDER BY tanggal DESC`,
        sql`SELECT id, property_id AS "propertyId", tanggal::text AS "tanggal", tipe, kategori, deskripsi, jumlah, (bukti_bayar IS NOT NULL AND bukti_bayar <> '') AS "hasBukti" FROM finance_transactions ORDER BY tanggal DESC`,
      ]);

    let billingSettings: { dueDay: number; reminderDays: number[]; tataTertib?: string } = {
      dueDay: 1,
      reminderDays: [1, 5, 10],
    };
    try {
      const settingsRows = await sql`
        SELECT due_day AS "dueDay", reminder_days AS "reminderDays", tata_tertib AS "tataTertib"
        FROM app_settings
        WHERE id = 'default'
        LIMIT 1
      `;
      if (settingsRows.length > 0) {
        billingSettings = {
          dueDay: Number(settingsRows[0].dueDay) || 1,
          reminderDays: Array.isArray(settingsRows[0].reminderDays)
            ? settingsRows[0].reminderDays
            : [1, 5, 10],
          tataTertib: settingsRows[0].tataTertib || undefined,
        };
      }
    } catch {
      // Tabel app_settings belum dibuat, gunakan default
    }

    return NextResponse.json({
      properties,
      rooms,
      tenants,
      reports,
      transactions,
      billingSettings,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
