import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_GOOGLE, kunciGoogle, URI_KEMBALI, type SesiGoogle } from "@/lib/google";
import { supabaseServer } from "@/lib/supabase/server";

/** Tujuan kembali dari Google (lib/google.ts). Berhasil: sesi dibuat, lalu ke /admin. */
export async function GET(req: NextRequest) {
  const berhasil = await masuk(req).catch((e) => { console.error("login google:", e instanceof Error ? e.message : "gagal"); return false; });
  const res = NextResponse.redirect(new URL(berhasil ? "/admin" : "/masuk?galat=google", req.url));
  res.cookies.set(COOKIE_GOOGLE, "", { maxAge: 0, path: "/auth/google" });
  return res;
}

async function masuk(req: NextRequest) {
  const kunci = kunciGoogle(req.nextUrl.origin);
  const kode = req.nextUrl.searchParams.get("code");
  const simpanan = req.cookies.get(COOKIE_GOOGLE)?.value;
  if (!kunci || !kode || !simpanan) return false;
  const sesi = JSON.parse(simpanan) as SesiGoogle;
  if (!sesi.state || req.nextUrl.searchParams.get("state") !== sesi.state) return false;

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code", code: kode, redirect_uri: URI_KEMBALI,
      client_id: kunci.id, client_secret: kunci.secret, code_verifier: sesi.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const t = await r.json() as { id_token?: string; access_token?: string; error?: string };
  if (!r.ok || !t.id_token) throw new Error(`token ${r.status} ${t.error ?? ""}`);

  const { error } = await (await supabaseServer()).auth.signInWithIdToken({
    provider: "google", token: t.id_token, access_token: t.access_token, nonce: sesi.nonce,
  });
  if (error) throw new Error(`supabase ${error.message}`);
  return true;
}
