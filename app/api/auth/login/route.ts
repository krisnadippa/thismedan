import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

// Rate limiter sederhana per IP (maks 5 percobaan gagal per 15 menit)
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const now = Date.now();
  const record = attempts.get(ip);

  if (record && now < record.resetAt && record.count >= MAX_ATTEMPTS) {
    const waitMinutes = Math.ceil((record.resetAt - now) / 60000);
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan login. Coba lagi dalam ${waitMinutes} menit.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    const validUser = process.env.ADMIN_USERNAME || "admin";
    const validPass = process.env.ADMIN_PASSWORD || "kostmedan-admin-2026";

    if (username !== validUser || password !== validPass) {
      const current =
        record && now < record.resetAt
          ? record
          : { count: 0, resetAt: now + WINDOW_MS };
      current.count += 1;
      attempts.set(ip, current);

      return NextResponse.json(
        { error: "Username atau password salah." },
        { status: 401 }
      );
    }

    // Reset rate limit saat berhasil login
    attempts.delete(ip);

    const token = await createSessionToken(username);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 hari
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }
}
