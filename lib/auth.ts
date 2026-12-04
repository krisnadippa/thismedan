const SESSION_COOKIE_NAME = "kostmedan_session";

function getSecret(): string {
  return process.env.AUTH_SECRET || "kostmedan-fallback-dev-secret";
}

async function signHmac(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSessionToken(username: string): Promise<string> {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 hari
  const payload = btoa(JSON.stringify({ username, exp }));
  const sig = await signHmac(payload, getSecret());
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined
): Promise<{ username: string } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  try {
    const expectedSig = await signHmac(payload, getSecret());
    if (sig.length !== expectedSig.length) return null;

    // Constant-time comparison
    let diff = 0;
    for (let i = 0; i < sig.length; i++) {
      diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
    }
    if (diff !== 0) return null;

    const decoded = JSON.parse(atob(payload)) as {
      username: string;
      exp: number;
    };
    if (!decoded.exp || Date.now() > decoded.exp) return null;
    return { username: decoded.username };
  } catch {
    return null;
  }
}

export { SESSION_COOKIE_NAME };
