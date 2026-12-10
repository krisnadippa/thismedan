import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

/**
 * Public Catalog API untuk Landing Page KOSTMEDAN.
 * Hanya mengekspos data publik cabang properti dan kamar yang KOSONG / TERSEDIA
 * (tidak mengekspos data pribadi penghuni, laporan, maupun transaksi keuangan).
 */
export async function GET() {
  try {
    const sql = getDb();

    const [properties, availableRooms] = await Promise.all([
      sql`
        SELECT
          p.id,
          p.nama,
          p.alamat,
          p.nama_admin AS "namaAdmin",
          p.nomor_admin AS "nomorAdmin",
          p.gambar,
          p.maps_url AS "mapsUrl",
          p.created_at::text AS "createdAt",
          COUNT(DISTINCT r.id)::int AS "totalKamar",
          COUNT(DISTINCT r.id) FILTER (WHERE t.id IS NULL)::int AS "kamarTersedia"
        FROM properties p
        LEFT JOIN rooms r ON r.property_id = p.id
        LEFT JOIN tenants t ON t.room_id = r.id
        GROUP BY p.id
        ORDER BY p.created_at DESC
      `,
      sql`
        SELECT
          r.id,
          r.property_id AS "propertyId",
          r.nomor_kamar AS "nomorKamar",
          r.harga_bulanan AS "hargaBulanan",
          r.harga_tahunan AS "hargaTahunan",
          r.fasilitas,
          r.gambar,
          (NOT EXISTS (SELECT 1 FROM tenants t WHERE t.room_id = r.id)) AS "tersedia",
          p.nama AS "namaProperti",
          p.alamat AS "alamatProperti",
          p.nama_admin AS "namaAdmin",
          p.nomor_admin AS "nomorAdmin"
        FROM rooms r
        JOIN properties p ON p.id = r.property_id
        ORDER BY (NOT EXISTS (SELECT 1 FROM tenants t WHERE t.room_id = r.id)) DESC, r.harga_bulanan ASC, r.nomor_kamar ASC
      `,
    ]);

    return NextResponse.json(
      {
        properties,
        availableRooms,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        properties: [],
        availableRooms: [],
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}
