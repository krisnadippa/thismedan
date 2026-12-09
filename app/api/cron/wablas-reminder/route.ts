import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

/**
 * Endpoint Cron untuk mengirim pengingat tagihan WhatsApp via Wablas
 * pada H-1 (besok jatuh tempo) dan Hari H (jatuh tempo hari ini).
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const wablasDomain = process.env.WABLAS_DOMAIN;
  const wablasToken = process.env.WABLAS_TOKEN;

  if (!wablasDomain || !wablasToken) {
    return NextResponse.json(
      { error: "WABLAS_DOMAIN atau WABLAS_TOKEN belum diatur di .env.local" },
      { status: 500 }
    );
  }

  const today = new Date();
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;

  const hariIni = fmt(today);
  const currentDayOfMonth = today.getDate();

  try {
    const sql = getDb();

    let reminderDays = [1, 5, 10];
    try {
      const settingsRows = await sql`
        SELECT reminder_days AS "reminderDays" FROM app_settings WHERE id = 'default' LIMIT 1
      `;
      if (
        settingsRows.length > 0 &&
        Array.isArray(settingsRows[0].reminderDays)
      ) {
        reminderDays = settingsRows[0].reminderDays.map(Number);
      }
    } catch {
      // Gunakan default [1, 5, 10]
    }

    if (!reminderDays.includes(currentDayOfMonth)) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: `Hari ini tanggal ${currentDayOfMonth}, bukan jadwal pengingat (${reminderDays.join(", ")}).`,
        sentCount: 0,
      });
    }

    const dueTenants = await sql`
      SELECT
        t.nama,
        t.no_hp AS "noHp",
        t.tipe_sewa AS "tipeSewa",
        t.tanggal_masuk::text AS "tanggalMasuk",
        t.jatuh_tempo_berikutnya::text AS "jatuhTempo",
        r.id AS "roomId",
        r.nomor_kamar AS "nomorKamar",
        r.harga_bulanan AS "hargaBulanan",
        r.harga_tahunan AS "hargaTahunan",
        p.nama AS "namaProperti",
        p.alamat AS "alamatProperti",
        p.nama_admin AS "namaAdmin",
        p.nomor_admin AS "nomorAdmin"
      FROM tenants t
      JOIN rooms r ON r.id = t.room_id
      JOIN properties p ON p.id = t.property_id
      WHERE t.jatuh_tempo_berikutnya <= ${hariIni}::date
    `;

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
      "https://kostkostanmedan.com";

    const results = [];
    for (const tenant of dueTenants) {
      const tagihan =
        tenant.tipeSewa === "bulanan"
          ? tenant.hargaBulanan
          : tenant.hargaTahunan;
      const nominal = new Intl.NumberFormat("id-ID").format(tagihan);
      const reminderIndex = reminderDays.indexOf(currentDayOfMonth) + 1;
      const laporUrl = `${baseUrl}/lapor/${tenant.roomId}`;

      const message =
        `Yth. *${tenant.nama}*,\n\n` +
        `Berikut kami sampaikan *Pengingat Pembayaran Sewa (Tahap ${reminderIndex})* untuk hunian Anda:\n\n` +
        `----------------------------\n` +
        `*Properti:* ${tenant.namaProperti}\n` +
        `*Alamat:* ${tenant.alamatProperti}\n` +
        `*Kamar:* ${tenant.nomorKamar}\n` +
        `*Paket Sewa:* ${tenant.tipeSewa === "bulanan" ? "Bulanan" : "Tahunan"}\n` +
        `*Jatuh Tempo:* ${tenant.jatuhTempo}\n` +
        `*Total Tagihan:* Rp ${nominal}\n` +
        `----------------------------\n\n` +
        `Mohon melakukan pembayaran sebelum atau tepat pada tanggal jatuh tempo dan kirimkan bukti transfer kepada admin:\n` +
        `*Admin:* ${tenant.namaAdmin} (${tenant.nomorAdmin})\n\n` +
        `Apabila terdapat kendala pada kamar atau fasilitas bersama, silakan sampaikan melalui link pelaporan resmi berikut:\n` +
        `${laporUrl}\n\n` +
        `Terima kasih atas kerja sama dan perhatiannya.\n` +
        `Salam hangat,\n` +
        `*Manajemen ${tenant.namaProperti}*`;

      const res = await sendWablasMessage(tenant.noHp, message);
      results.push({ nama: tenant.nama, jatuhTempo: tenant.jatuhTempo, res });
    }

    return NextResponse.json({
      ok: true,
      hariIni,
      reminderDays,
      sentCount: results.length,
      results,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cron error" },
      { status: 500 }
    );
  }
}

async function sendWablasMessage(phone: string, message: string) {
  const wablasDomain = process.env.WABLAS_DOMAIN!.replace(/\/+$/, "");
  const wablasToken = process.env.WABLAS_TOKEN!;
  const wablasSecret = process.env.WABLAS_SECRET_KEY;
  const authHeader = wablasSecret
    ? `${wablasToken}.${wablasSecret}`
    : wablasToken;

  const normalizedPhone = phone.replace(/\D/g, "").replace(/^0/, "62");

  // Coba endpoint v1 (/api/send-message)
  const resV1 = await fetch(`${wablasDomain}/api/send-message`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      phone: normalizedPhone,
      message,
    }),
  });

  const dataV1 = await resV1.json();
  if (resV1.status !== 404 && dataV1?.code !== 404) {
    return dataV1;
  }

  // Fallback ke endpoint v2 (/api/v2/send-message) jika v1 mengembalikan 404
  const resV2 = await fetch(`${wablasDomain}/api/v2/send-message`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      data: [{ phone: normalizedPhone, message }],
    }),
  });

  return resV2.json();
}
