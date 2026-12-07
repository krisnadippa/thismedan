import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await context.params;
    const sql = getDb();

    const rows = await sql`
      SELECT
        r.id,
        r.property_id AS "propertyId",
        r.nomor_kamar AS "nomorKamar",
        r.harga_bulanan AS "hargaBulanan",
        r.harga_tahunan AS "hargaTahunan",
        r.fasilitas,
        r.gambar,
        (t.id IS NULL) AS "tersedia",
        p.nama AS "namaProperti",
        p.alamat AS "alamatProperti",
        p.maps_url AS "mapsUrl",
        p.nama_admin AS "namaAdmin",
        p.nomor_admin AS "nomorAdmin"
      FROM rooms r
      JOIN properties p ON p.id = r.property_id
      LEFT JOIN tenants t ON t.room_id = r.id
      WHERE r.id = ${roomId}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Kamar tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json(rows[0], {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
