import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { sendWablasMessage } from "@/lib/wablas";

export async function POST(request: Request) {
  try {
    const sql = getDb();
    const body = await request.json();
    const { action, payload } = body;

    switch (action) {
      case "addProperty": {
        await sql`
          INSERT INTO properties (id, nama, alamat, nama_admin, nomor_admin, gambar, maps_url, created_at)
          VALUES (${payload.id}, ${payload.nama}, ${payload.alamat}, ${payload.namaAdmin}, ${payload.nomorAdmin}, ${payload.gambar || ""}, ${payload.mapsUrl || ""}, ${payload.createdAt})
        `;
        break;
      }
      case "updateProperty": {
        await sql`
          UPDATE properties
          SET nama = ${payload.nama}, alamat = ${payload.alamat}, nama_admin = ${payload.namaAdmin}, nomor_admin = ${payload.nomorAdmin}, gambar = ${payload.gambar || ""}, maps_url = ${payload.mapsUrl || ""}
          WHERE id = ${payload.id}
        `;
        break;
      }
      case "deleteProperty": {
        await sql`DELETE FROM properties WHERE id = ${payload.id}`;
        break;
      }
      case "addRoom": {
        await sql`
          INSERT INTO rooms (id, property_id, nomor_kamar, harga_bulanan, harga_tahunan, fasilitas, gambar)
          VALUES (${payload.id}, ${payload.propertyId}, ${payload.nomorKamar}, ${payload.hargaBulanan}, ${payload.hargaTahunan}, ${payload.fasilitas}, ${payload.gambar || ""})
        `;
        break;
      }
      case "updateRoom": {
        await sql`
          UPDATE rooms
          SET property_id = ${payload.propertyId}, nomor_kamar = ${payload.nomorKamar}, harga_bulanan = ${payload.hargaBulanan}, harga_tahunan = ${payload.hargaTahunan}, fasilitas = ${payload.fasilitas}, gambar = ${payload.gambar || ""}
          WHERE id = ${payload.id}
        `;
        break;
      }
      case "deleteRoom": {
        await sql`DELETE FROM rooms WHERE id = ${payload.id}`;
        break;
      }
      case "addTenant": {
        await sql`
          INSERT INTO tenants (id, property_id, room_id, nama, no_hp, tipe_sewa, tanggal_masuk, jatuh_tempo_berikutnya, catatan, foto_ktp)
          VALUES (${payload.tenant.id}, ${payload.tenant.propertyId}, ${payload.tenant.roomId}, ${payload.tenant.nama}, ${payload.tenant.noHp}, ${payload.tenant.tipeSewa}, ${payload.tenant.tanggalMasuk}, ${payload.tenant.jatuhTempoBerikutnya}, ${payload.tenant.catatan || ""}, ${payload.tenant.fotoKtp || ""})
        `;
        if (payload.transaction) {
          await sql`
            INSERT INTO finance_transactions (id, property_id, tanggal, tipe, kategori, deskripsi, jumlah, bukti_bayar)
            VALUES (${payload.transaction.id}, ${payload.transaction.propertyId}, ${payload.transaction.tanggal}, ${payload.transaction.tipe}, ${payload.transaction.kategori}, ${payload.transaction.deskripsi}, ${payload.transaction.jumlah}, ${payload.transaction.buktiBayar ?? null})
          `;
        }

        // Kirim greeting otomatis via Wablas ke penghuni baru
        try {
          const infoRows = await sql`
            SELECT p.nama AS "namaProperti", r.nomor_kamar AS "nomorKamar"
            FROM rooms r
            JOIN properties p ON p.id = r.property_id
            WHERE r.id = ${payload.tenant.roomId}
            LIMIT 1
          `;
          if (infoRows.length > 0 && payload.tenant.noHp) {
            const info = infoRows[0];
            const origin =
              process.env.NEXT_PUBLIC_APP_URL ||
              request.headers.get("origin") ||
              "http://localhost:3000";
            const laporUrl = `${origin}/lapor/${payload.tenant.roomId}`;

            const greeting =
              `Halo *${payload.tenant.nama}*,\n\n` +
              `Selamat datang di *${info.namaProperti}* (Kamar *${info.nomorKamar}*).\n\n` +
              `Silahkan baca ketentuan kos untuk kenyamanan bersama.\n\n` +
              `Jika ada masalah keluhan kamar atau fasilitas umum, silahkan lapor melalui link berikut:\n` +
              `${laporUrl}\n\n` +
              `Terima kasih dan selamat beristirahat.`;

            await sendWablasMessage(payload.tenant.noHp, greeting);
          }
        } catch {
          // Abaikan error Wablas agar proses simpan penghuni tetap berhasil
        }
        break;
      }
      case "markTenantPaid": {
        if (payload.roomId) {
          await sql`
            UPDATE tenants SET jatuh_tempo_berikutnya = ${payload.nextDue} WHERE room_id = ${payload.roomId}
          `;
        } else {
          await sql`
            UPDATE tenants SET jatuh_tempo_berikutnya = ${payload.nextDue} WHERE id = ${payload.tenantId}
          `;
        }
        if (payload.transaction) {
          await sql`
            INSERT INTO finance_transactions (id, property_id, tanggal, tipe, kategori, deskripsi, jumlah, bukti_bayar)
            VALUES (${payload.transaction.id}, ${payload.transaction.propertyId}, ${payload.transaction.tanggal}, ${payload.transaction.tipe}, ${payload.transaction.kategori}, ${payload.transaction.deskripsi}, ${payload.transaction.jumlah}, ${payload.transaction.buktiBayar ?? null})
          `;
        }

        // Kirim greeting otomatis via Wablas ke penghuni baru
        try {
          const infoRows = await sql`
            SELECT p.nama AS "namaProperti", r.nomor_kamar AS "nomorKamar"
            FROM rooms r
            JOIN properties p ON p.id = r.property_id
            WHERE r.id = ${payload.tenant.roomId}
            LIMIT 1
          `;
          if (infoRows.length > 0 && payload.tenant.noHp) {
            const info = infoRows[0];
            const origin =
              process.env.NEXT_PUBLIC_APP_URL ||
              request.headers.get("origin") ||
              "http://localhost:3000";
            const laporUrl = `${origin}/lapor/${payload.tenant.roomId}`;

            const greeting =
              `Halo *${payload.tenant.nama}*,\n\n` +
              `Selamat datang di *${info.namaProperti}* (Kamar *${info.nomorKamar}*).\n\n` +
              `Silahkan baca ketentuan kos untuk kenyamanan bersama.\n\n` +
              `Jika ada masalah keluhan kamar atau fasilitas umum, silahkan lapor melalui link berikut:\n` +
              `${laporUrl}\n\n` +
              `Terima kasih dan selamat beristirahat.`;

            await sendWablasMessage(payload.tenant.noHp, greeting);
          }
        } catch {
          // Abaikan error Wablas agar proses simpan penghuni tetap berhasil
        }
        break;
      }
      case "updateTenant": {
        await sql`
          UPDATE tenants
          SET nama = ${payload.nama},
              no_hp = ${payload.noHp},
              catatan = ${payload.catatan || ""},
              foto_ktp = ${payload.fotoKtp || ""},
              tanggal_masuk = COALESCE(${payload.tanggalMasuk || null}::date, tanggal_masuk),
              jatuh_tempo_berikutnya = COALESCE(${payload.jatuhTempoBerikutnya || null}::date, jatuh_tempo_berikutnya)
          WHERE id = ${payload.id}
        `;
        if (payload.roomId && (payload.tanggalMasuk || payload.jatuhTempoBerikutnya)) {
          await sql`
            UPDATE tenants
            SET tanggal_masuk = COALESCE(${payload.tanggalMasuk || null}::date, tanggal_masuk),
                jatuh_tempo_berikutnya = COALESCE(${payload.jatuhTempoBerikutnya || null}::date, jatuh_tempo_berikutnya)
            WHERE room_id = ${payload.roomId}
          `;
        }
        break;
      }
      case "removeTenant": {
        await sql`DELETE FROM tenants WHERE id = ${payload.id}`;
        break;
      }
      case "addReport": {
        await sql`
          INSERT INTO tenant_reports (id, property_id, room_id, nama_penghuni, kategori, judul, deskripsi, tanggal, status)
          VALUES (${payload.id}, ${payload.propertyId}, ${payload.roomId}, ${payload.namaPenghuni}, ${payload.kategori}, ${payload.judul}, ${payload.deskripsi || ""}, ${payload.tanggal}, ${payload.status})
        `;
        break;
      }
      case "updateReportStatus": {
        await sql`UPDATE tenant_reports SET status = ${payload.status} WHERE id = ${payload.id}`;
        break;
      }
      case "deleteReport": {
        await sql`DELETE FROM tenant_reports WHERE id = ${payload.id}`;
        break;
      }
      case "addTransaction": {
        await sql`
          INSERT INTO finance_transactions (id, property_id, tanggal, tipe, kategori, deskripsi, jumlah, bukti_bayar)
          VALUES (${payload.id}, ${payload.propertyId}, ${payload.tanggal}, ${payload.tipe}, ${payload.kategori}, ${payload.deskripsi}, ${payload.jumlah}, ${payload.buktiBayar ?? null})
        `;
        break;
      }
      case "updateTransaction": {
        await sql`
          UPDATE finance_transactions
          SET property_id = ${payload.propertyId},
              tanggal = ${payload.tanggal},
              tipe = ${payload.tipe},
              kategori = ${payload.kategori},
              deskripsi = ${payload.deskripsi},
              jumlah = ${payload.jumlah}
          WHERE id = ${payload.id}
        `;
        break;
      }
      case "deleteTransaction": {
        await sql`DELETE FROM finance_transactions WHERE id = ${payload.id}`;
        break;
      }
      case "updateBillingSettings": {
        await sql`
          INSERT INTO app_settings (id, due_day, reminder_days, tata_tertib)
          VALUES ('default', ${payload.dueDay}, ${payload.reminderDays}, ${payload.tataTertib ?? null})
          ON CONFLICT (id) DO UPDATE
          SET due_day = EXCLUDED.due_day,
              reminder_days = EXCLUDED.reminder_days,
              tata_tertib = EXCLUDED.tata_tertib
        `;
        break;
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
