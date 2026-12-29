import "server-only";
import { createHash } from "node:crypto";

// Login Google lewat domain sendiri: halaman "Pilih akun" menampilkan spmbz.web.id, bukan alamat Supabase.
// Kode dari Google ditukar jadi ID token di server, lalu Supabase membuat sesi dari token itu.
// OAuth Client-nya harus sama dengan yang terpasang di Supabase → Authentication → Google.
const SITUS = process.env.NEXT_PUBLIC_SITE_URL ?? "https://spmbz.web.id";
export const URI_KEMBALI = new URL("/auth/google/callback", SITUS).href;
export const COOKIE_GOOGLE = "google_masuk";

export type SesiGoogle = { state: string; nonce: string; verifier: string };

/** Null selama GOOGLE_CLIENT_ID/SECRET belum diisi, atau dibuka dari alamat lain (mis. *.vercel.app). */
export function kunciGoogle(origin: string) {
  const id = process.env.GOOGLE_CLIENT_ID?.trim(), secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return id && secret && origin === new URL(SITUS).origin ? { id, secret } : null;
}

export const sha256 = (s: string, bentuk: "hex" | "base64url") => createHash("sha256").update(s).digest(bentuk);
