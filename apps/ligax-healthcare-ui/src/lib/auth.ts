// ─── Session token helpers ───────────────────────────────────────────────────
// Uses the Web Crypto API (available in both Edge and Node runtimes).
// Sessions are stateless signed tokens stored as httpOnly cookies.
// NEVER expose AUTH_SECRET in client code.

export const COOKIE_NAME = "ligax_session";
export const MAX_AGE_SECONDS = 8 * 60 * 60; // 8 hours

const VALID_CREDENTIALS = {
  username: "liga-uxstudio",
  password: "cr@nkshaft2026",
} as const;

interface SessionPayload {
  sub: string;
  role: string;
  iat: number;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    // Safe fallback for local dev — must override in production via env var
    return "ligax-dev-secret-CHANGE-IN-PRODUCTION-via-AUTH_SECRET";
  }
  return secret;
}

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function b64url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64urlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** Create a signed session token for the given user. */
export async function createSessionToken(username: string): Promise<string> {
  const payload: SessionPayload = {
    sub: username,
    role: "Attending Physician",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  };

  const payloadB64 = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const key = await importKey(getSecret());
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadB64),
  );

  return `${payloadB64}.${b64url(sig)}`;
}

/** Verify a session token. Returns the payload on success, null otherwise. */
export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const dot = token.indexOf(".");
    if (dot === -1) return null;

    const payloadB64 = token.slice(0, dot);
    const sigB64 = token.slice(dot + 1);

    const key = await importKey(getSecret());
    const sigBytes = b64urlDecode(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(payloadB64),
    );
    if (!valid) return null;

    const payload: SessionPayload = JSON.parse(
      atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/")),
    );

    if (payload.exp < Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}

/** Validate username + password against hardcoded credentials. */
export function validateCredentials(username: string, password: string): boolean {
  return (
    username === VALID_CREDENTIALS.username &&
    password === VALID_CREDENTIALS.password
  );
}
