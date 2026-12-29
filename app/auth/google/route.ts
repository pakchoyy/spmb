import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_GOOGLE, kunciGoogle, sha256, URI_KEMBALI, type SesiGoogle } from "@/lib/google";
import { supabaseServer } from "@/lib/supabase/server";

const acak = () => randomBytes(32).toString("base64url");

/** Mulai login Google. Sekolah baru diarahkan ke /daftar/lengkapi oleh wajibAdmin() setelahnya. */
export async function GET(req: NextRequest) {
  const kunci = kunciGoogle(req.nextUrl.origin);
  let tujuan: string | null;
  let sesi: SesiGoogle | null = null;

  if (kunci) {
    sesi = { state: acak(), nonce: acak(), verifier: acak() };
    tujuan = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: kunci.id, redirect_uri: URI_KEMBALI, response_type: "code", scope: "openid email profile",
      prompt: "select_account", state: sesi.state,
      nonce: sha256(sesi.nonce, "hex"), // Supabase mencocokkan hash ini dengan nonce asli
      code_challenge: sha256(sesi.verifier, "base64url"), code_challenge_method: "S256",
    })}`;
  } else {
    // cara lama lewat alamat Supabase; kembali ke /auth/callback
    const { data } = await (await supabaseServer()).auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: new URL("/auth/callback", req.nextUrl.origin).href, queryParams: { prompt: "select_account" } },
    });
    tujuan = data.url;
  }

  const res = NextResponse.redirect(tujuan ?? new URL("/masuk?galat=google", req.url));
  res.headers.set("Cache-Control", "no-store");
  const secure = req.nextUrl.protocol === "https:";
  if (sesi) res.cookies.set(COOKIE_GOOGLE, JSON.stringify(sesi), { maxAge: 600, httpOnly: true, sameSite: "lax", secure, path: "/auth/google" });
  const ref = req.nextUrl.searchParams.get("ref");
  if (ref && /^[A-Za-z0-9]{1,12}$/.test(ref)) res.cookies.set("ym_ref", ref.toUpperCase(), { maxAge: 3600, httpOnly: true, sameSite: "lax", secure, path: "/" });
  return res;
}
