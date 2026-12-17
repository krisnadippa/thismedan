import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    if (!id || (type !== "ktp" && type !== "bukti")) {
      return NextResponse.json(
        { error: "Parameter type dan id tidak valid" },
        { status: 400 }
      );
    }

    const sql = getDb();

    if (type === "ktp") {
      const rows = await sql`
        SELECT foto_ktp AS "data" FROM tenants WHERE id = ${id} LIMIT 1
      `;
      return NextResponse.json({ data: rows[0]?.data ?? null });
    }

    const rows = await sql`
      SELECT bukti_bayar AS "data" FROM finance_transactions WHERE id = ${id} LIMIT 1
    `;
    return NextResponse.json({ data: rows[0]?.data ?? null });
  } catch (err) {
    console.error("GET /api/media error:", err);
    return NextResponse.json(
      { error: "Gagal memuat gambar" },
      { status: 500 }
    );
  }
}
