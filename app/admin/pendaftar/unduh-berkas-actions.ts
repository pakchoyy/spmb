"use server";

import { wajibAdmin } from "@/lib/sekolah-saya";
import { supabaseService } from "@/lib/supabase/admin";
import { bacaFilter } from "@/lib/pendaftar";

export type IsiZip = { nama: string; url: string };
type Hasil = { ok: true; isi: IsiZip[]; sekolah: string } | { ok: false; pesan: string };

/** Nama aman untuk folder dan file di Windows maupun HP. */
const aman = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "").slice(0, 80) || "Tanpa nama";

/**
 * Daftar berkas + tautan sementara (1 jam). ZIP disusun di HP/laptop admin, jadi server tidak ikut menanggung isinya.
 * Bacaan lewat RLS (data sekolah sendiri), boleh kapan pun seperti unduh Excel.
 */
export async function daftarBerkas(cari: { id: string } | { kueri: string }): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const f = "kueri" in cari ? bacaFilter(Object.fromEntries(new URLSearchParams(cari.kueri))) : null;
  const semua: { path: string; nama: string }[] = [];
  for (let dari = 0; ; dari += 500) {
    let q = db.from("pendaftar").select("id,nomor,nama_anak,berkas(jenis,path)").order("dibuat_pada").order("id").range(dari, dari + 499);
    if ("id" in cari) q = q.eq("id", cari.id);
    if (f) {
      q = q.eq("diarsip", f.arsip === "1");
      if (f.status) q = q.eq("status", f.status);
      if (f.jalur) q = q.eq("jalur_id", f.jalur);
      if (f.q) q = q.or(`nama_anak.ilike.%${f.q}%,nomor.ilike.%${f.q}%`);
    }
    const { data, error } = await q;
    if (error) return { ok: false, pesan: "Gagal mengambil daftar berkas. Coba lagi." };
    for (const p of data) for (const b of p.berkas as { jenis: string; path: string }[]) {
      if (b.path.startsWith(`${sekolah.id}/`)) semua.push({ path: b.path, nama: `${aman(p.nama_anak)} (${aman(p.nomor)})/${aman(b.jenis)}.${b.path.split(".").pop()}` });
    }
    if (data.length < 500) break;
  }
  if (!semua.length) return { ok: false, pesan: "Belum ada berkas yang diunggah." };
  const isi: IsiZip[] = [];
  for (let i = 0; i < semua.length; i += 200) {
    const bagian = semua.slice(i, i + 200);
    const { data, error } = await supabaseService().storage.from("berkas").createSignedUrls(bagian.map((b) => b.path), 3600);
    if (error) return { ok: false, pesan: "Gagal menyiapkan berkas. Coba lagi." };
    data.forEach((d, n) => { if (d.signedUrl) isi.push({ nama: bagian[n].nama, url: d.signedUrl }); });
  }
  return isi.length ? { ok: true, isi, sekolah: sekolah.slug } : { ok: false, pesan: "Berkas tidak ditemukan di penyimpanan." };
}
