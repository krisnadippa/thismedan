import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const reportAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_REPORTS_PER_WINDOW = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_IMAGE_LENGTH = 350_000; // ~250 KB base64 WebP

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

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
        r.harga_bulanan AS "hargaBulanan",
        r.harga_tahunan AS "hargaTahunan",
        p.id AS "propertyId",
        p.nama AS "namaProperti",
        p.alamat AS "alamatProperti",
        t.nama AS "namaPenghuni",
        t.tipe_sewa AS "tipeSewa",
        t.jatuh_tempo_berikutnya::text AS "jatuhTempoBerikutnya"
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

    let tataTertib: string | null = null;
    try {
      const settingsRows = await sql`
        SELECT tata_tertib AS "tataTertib" FROM app_settings WHERE id = 'default' LIMIT 1
      `;
      tataTertib = settingsRows[0]?.tataTertib ?? null;
    } catch {
      // Abaikan jika kolom belum ada
    }

    let pendingProofImage: string | null = null;
    try {
      const proofRows = await sql`
        SELECT gambar FROM tenant_reports
        WHERE room_id = ${roomId}
          AND kategori = 'Pembayaran Sewa'
          AND status <> 'Selesai'
          AND gambar IS NOT NULL
          AND gambar <> ''
        ORDER BY tanggal DESC
        LIMIT 1
      `;
      pendingProofImage = proofRows[0]?.gambar ?? null;
    } catch {
      // Abaikan
    }

    return NextResponse.json({ ...rows[0], tataTertib, pendingProofImage });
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
  const ip = getClientIp(request);
  const now = Date.now();
  const rec = reportAttempts.get(ip);
  if (rec && now < rec.resetAt && rec.count >= MAX_REPORTS_PER_WINDOW) {
    return NextResponse.json(
      { error: "Terlalu banyak laporan dikirim. Coba lagi nanti." },
      { status: 429 }
    );
  }

  try {
    const { roomId } = await context.params;
    const sql = getDb();
    const body = await request.json();

    const judul = String(body.judul || "").trim();
    const deskripsi = String(body.deskripsi || "").trim();
    const gambar = String(body.gambar || "");

    if (!judul || judul.length > 120) {
      return NextResponse.json(
        { error: "Judul keluhan wajib diisi (maksimal 120 karakter)." },
        { status: 400 }
      );
    }

    if (deskripsi.length > 1000) {
      return NextResponse.json(
        { error: "Deskripsi maksimal 1000 karakter." },
        { status: 400 }
      );
    }

    if (
      gambar &&
      (!gambar.startsWith("data:image/") || gambar.length > MAX_IMAGE_LENGTH)
    ) {
      return NextResponse.json(
        { error: "Format atau ukuran gambar tidak valid (maks ~250 KB)." },
        { status: 400 }
      );
    }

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
      VALUES (${id}, ${room.propertyId}, ${roomId}, ${namaPenghuni}, ${kategori}, ${judul}, ${deskripsi}, ${today}, 'Baru', ${gambar})
    `;

    const current =
      rec && now < rec.resetAt
        ? rec
        : { count: 0, resetAt: now + WINDOW_MS };
    current.count += 1;
    reportAttempts.set(ip, current);

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
