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
        r.id AS "roomId",
        r.nomor_kamar AS "nomorKamar",
        p.id AS "propertyId",
        p.nama AS "namaProperti",
        p.alamat AS "alamatProperti",
        t.nama AS "namaPenghuni"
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

    return NextResponse.json(rows[0]);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await context.params;
    const sql = getDb();
    const body = await request.json();

    const rooms = await sql`
      SELECT r.id, r.property_id AS "propertyId", t.nama AS "namaPenghuni"
      FROM rooms r
      LEFT JOIN tenants t ON t.room_id = r.id
      WHERE r.id = ${roomId}
      LIMIT 1
    `;

    if (rooms.length === 0) {
      return NextResponse.json(
        { error: "Kamar tidak ditemukan" },
        { status: 404 }
      );
    }

    const room = rooms[0];
    const id = `rep-${Date.now()}`;
    const today = new Date().toISOString().split("T")[0];
    const namaPenghuni = body.namaPenghuni || room.namaPenghuni || "Penghuni";
    const kategori = `[${body.lingkup || "Kamar"}] ${body.kategori || "Kerusakan"}`;

    await sql`
      INSERT INTO tenant_reports (id, property_id, room_id, nama_penghuni, kategori, judul, deskripsi, tanggal, status, gambar)
      VALUES (${id}, ${room.propertyId}, ${roomId}, ${namaPenghuni}, ${kategori}, ${body.judul}, ${body.deskripsi || ""}, ${today}, 'Baru', ${body.gambar || ""})
    `;

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
