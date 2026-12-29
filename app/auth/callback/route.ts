import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Tujuan kembali login Google cara lama (lewat alamat Supabase), dimulai dari /auth/google.
// Kode ditukar jadi sesi (cookie), lalu ke /admin.
export async function GET(req: NextRequest) {
  const kode = req.nextUrl.searchParams.get("code");
  if (kode) {
    const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(kode);
    if (!error) return NextResponse.redirect(new URL("/admin", req.url));
  }
  return NextResponse.redirect(new URL("/masuk?galat=google", req.url));
}
