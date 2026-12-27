import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { aturTrial } from "@/lib/trial";
import { adalahPemilik } from "@/lib/pemilik";

export type SekolahSaya = { id: string; slug: string; nama: string };

/**
 * Pengaman halaman admin: harus login, dan harus punya sekolah.
 * Jika baru konfirmasi email, sekolah dibuat dari data yang diisi saat daftar.
 * cache(): layout dan halaman berbagi satu pemeriksaan per kunjungan.
 */
export const wajibAdmin = cache(async () => {
  const db = await supabaseServer();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/masuk");

  const ambil = () => db.from("sekolah").select("id, slug, nama").maybeSingle();
  let { data: sekolah } = await ambil();
  if (!sekolah) {
    const m = (user.user_metadata ?? {}) as Record<string, string | undefined>;
    if (m.slug && m.nama) {
      const { data: sid, error } = await db.rpc("buat_sekolah", {
        p_slug: m.slug, p_nama: m.nama, p_npsn: m.npsn ?? "", p_kode_ref: m.kode_ref ?? "",
      });
      if (!error) {
        await aturTrial(sid);
        if (m.wa) await db.from("sekolah").update({ kontak_wa: m.wa }).eq("slug", m.slug);
        ({ data: sekolah } = await ambil());
      }
    }
  }
  if (!sekolah && adalahPemilik(user)) redirect("/super"); // pemilik tidak punya sekolah
  if (!sekolah) redirect("/daftar/lengkapi"); // slug keburu dipakai orang lain, dll.
  return { db, user, sekolah: sekolah as SekolahSaya };
});

/** Status langganan sekolah yang sedang login; dipakai layout dan halaman, dibaca sekali per kunjungan. */
export const statusSaya = cache(async () => (await wajibAdmin()).db.rpc("status_saya"));
