/**
 * Lark API Client — Token Management
 *
 * Mengelola tenant_access_token untuk akses Lark Sheets API.
 * Token di-cache di memori dan di-refresh otomatis saat mendekati kedaluwarsa.
 */

const LARK_BASE_URL = process.env.LARK_BASE_URL || "https://open.larksuite.com/open-apis";
const LARK_APP_ID = process.env.LARK_APP_ID!;
const LARK_APP_SECRET = process.env.LARK_APP_SECRET!;

interface TokenCache {
  token: string;
  expiresAt: number; // timestamp ms
}

let tokenCache: TokenCache | null = null;

/**
 * Mendapatkan tenant_access_token (dari cache atau request baru)
 */
export async function getTenantToken(): Promise<string> {
  // Gunakan cache jika masih valid (5 menit sebelum kedaluwarsa)
  if (tokenCache && Date.now() < tokenCache.expiresAt - 5 * 60 * 1000) {
    return tokenCache.token;
  }

  const res = await fetch(`${LARK_BASE_URL}/auth/v3/tenant_access_token/internal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      app_id: LARK_APP_ID,
      app_secret: LARK_APP_SECRET,
    }),
  });

  if (!res.ok) {
    throw new Error(`Gagal mendapatkan token Lark: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();

  if (data.code !== 0) {
    throw new Error(`Lark auth error: ${data.msg}`);
  }

  tokenCache = {
    token: data.tenant_access_token,
    expiresAt: Date.now() + data.expire * 1000, // expire dalam detik
  };

  return tokenCache.token;
}

/**
 * Fetch helper dengan Authorization header dan retry sederhana
 */
export async function larkFetch(
  path: string,
  options: RequestInit = {},
  retries = 2
): Promise<Response> {
  const token = await getTenantToken();

  const res = await fetch(`${LARK_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  // Retry jika token expired (force refresh)
  if (res.status === 401 && retries > 0) {
    tokenCache = null;
    return larkFetch(path, options, retries - 1);
  }

  return res;
}

/**
 * Lark API base URL (untuk debugging)
 */
export function getLarkBaseUrl() {
  return LARK_BASE_URL;
}

