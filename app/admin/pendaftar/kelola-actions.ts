"use server";

import { revalidatePath } from "next/cache";
import { wajibAdmin } from "@/lib/sekolah-saya";
import { supabaseService } from "@/lib/supabase/admin";
import { MIME, normalWa } from "@/lib/berkas";
import { galatIsian, rapikan } from "@/lib/dapodik";
import { izinUnggah, jenisAman, periksaDanCatat, terimaLangsung, type Izin } from "@/lib/berkas-server";

type Gagal = { ok: false; pesan: string };
type Hasil = { ok: true } | Gagal;
const gagal = (pesan: string): Gagal => ({ ok: false, pesan });
const UUID = /^[0-9a-f-]{36}$/;
const TIDAK_ADA = "Pendaftar tidak ditemukan.";

/**
 * Menulis memakai service_role (RLS dilewati), jadi langganan diperiksa di sini
 * dan setiap kueri di bawah wajib dibatasi sekolah_id milik admin yang login.
 */
async function wajibTulis() {
  const { db, sekolah } = await wajibAdmin();
  const { data } = await db.rpc("status_saya");
  const boleh = ["trial", "aktif"].includes((data as { status: string } | null)?.status ?? "");
  return { sekolah, boleh, svc: supabaseService() };
}
const NONAKTIF = "Langganan tidak aktif, data hanya bisa dibaca.";

const segarkan = (id?: string) => { revalidatePath("/admin"); if (id) revalidatePath(`/admin/pendaftar/${id}`); };

export async function simpanPendaftar(d: {
  id?: string; nama: string; tglLahir: string; wa: string; jalur: string; isian: Record<string, string>; setuju: boolean;
}): Promise<{ ok: true; id: string } | Gagal> {
  const { sekolah, boleh, svc } = await wajibTulis();
  if (!boleh) return gagal(NONAKTIF);
  const nama = d.nama.trim().slice(0, 100);
  if (nama.length < 2) return gagal("Isi nama lengkap anak.");
  const lahir = /^\d{4}-\d{2}-\d{2}$/.test(d.tglLahir) ? new Date(`${d.tglLahir}T00:00:00Z`).getTime() : NaN;
  if (Number.isNaN(lahir)) return gagal("Isi tanggal lahir.");
  if (lahir > Date.now() || lahir < Date.now() - 30 * 365.25 * 86400000) return gagal("Tanggal lahir tidak valid.");
  const wa = d.wa.trim() ? normalWa(d.wa) : null;
  if (d.wa.trim() && !wa) return gagal("Isi nomor WhatsApp yang benar, contoh 081234567890.");

  let lama: Record<string, string> = {};
  if (d.id) {
    if (!UUID.test(d.id)) return gagal(TIDAK_ADA);
    const { data } = await svc.from("pendaftar").select("isian").eq("id", d.id).eq("sekolah_id", sekolah.id).maybeSingle();
    if (!data) return gagal(TIDAK_ADA);
    lama = (data.isian ?? {}) as Record<string, string>;
  } else if (!d.setuju) return gagal("Centang persetujuan orang tua/wali.");

  const { data: jalur } = await svc.from("jalur").select("id").eq("sekolah_id", sekolah.id);
  if (d.jalur ? !jalur?.some((j) => j.id === d.jalur) : !d.id && jalur?.length) return gagal("Pilih jalur pendaftaran.");

  // hanya pertanyaan yang ada di formulir, ditambah isian lama yang pertanyaannya sudah dihapus
  const { data: form } = await svc.from("form_field").select("label").eq("sekolah_id", sekolah.id).order("urutan").order("id");
  const isian: Record<string, string> = {};
  for (const k of new Set([...(form ?? []).map((f) => f.label as string), ...Object.keys(lama)])) {
    const v = rapikan(k, String(d.isian[k] ?? "")).slice(0, 500);
    const salah = v !== lama[k] && galatIsian(k, v); // data lama yang tidak diubah tidak menghalangi simpan
    if (salah) return gagal(salah);
    if (v) isian[k] = v;
  }

  const baris = { nama_anak: nama, tanggal_lahir: d.tglLahir, wa_ortu: wa, jalur_id: d.jalur || null, isian };
  if (d.id) {
    const { error } = await svc.from("pendaftar").update(baris).eq("id", d.id).eq("sekolah_id", sekolah.id);
    if (error) return gagal("Gagal menyimpan. Coba lagi.");
    segarkan(d.id);
    return { ok: true, id: d.id };
  }
  // nomor 6 angka unik per sekolah; ulangi bila kebetulan sama
  for (let i = 0; i < 5; i++) {
    const nomor = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const { data, error } = await svc.from("pendaftar")
      .insert({ ...baris, sekolah_id: sekolah.id, nomor, setuju_privasi_pada: new Date().toISOString() }).select("id").single();
    if (data) { await terimaLangsung(sekolah.id, { id: data.id as string }); segarkan(); return { ok: true, id: data.id as string }; }
    if (error?.code !== "23505") break;
  }
  return gagal("Gagal menyimpan. Coba lagi.");
}

/** Hapus permanen satu pendaftar. Berkas dihapus dulu supaya tidak ada berkas yatim. */
export async function hapusPendaftar(id: string): Promise<Hasil> {
  const { sekolah, boleh, svc } = await wajibTulis();
  if (!boleh) return gagal(NONAKTIF);
  if (!UUID.test(id)) return gagal(TIDAK_ADA);
  const { data: p } = await svc.from("pendaftar").select("id").eq("id", id).eq("sekolah_id", sekolah.id).maybeSingle();
  if (!p) return gagal(TIDAK_ADA);
  const folder = `${sekolah.id}/${id}`;
  const { data: isi, error: e1 } = await svc.storage.from("berkas").list(folder, { limit: 1000 });
  if (e1) return gagal("Gagal menghapus berkas. Coba lagi.");
  if (isi.length) {
    const { error } = await svc.storage.from("berkas").remove(isi.map((o) => `${folder}/${o.name}`));
    if (error) return gagal("Gagal menghapus berkas. Coba lagi.");
  }
  const { error } = await svc.from("pendaftar").delete().eq("id", id).eq("sekolah_id", sekolah.id);
  if (error) return gagal("Gagal menghapus data. Coba lagi.");
  segarkan();
  return { ok: true };
}

export async function mintaUnggahAdmin(id: string, jenis: string, tipe: string, ukuran: number): Promise<Izin> {
  const { sekolah, boleh, svc } = await wajibTulis();
  if (!boleh) return gagal(NONAKTIF);
  const nama = jenis.trim();
  if (nama.length > 80 || !/[a-z0-9]/i.test(nama)) return gagal("Isi nama berkas, contoh: Kartu Keluarga.");
  if (!UUID.test(id)) return gagal(TIDAK_ADA);
  const { data: p } = await svc.from("pendaftar").select("jalur(syarat_berkas),berkas(jenis)").eq("id", id).eq("sekolah_id", sekolah.id).maybeSingle();
  if (!p) return gagal(TIDAK_ADA);
  // nama yang hampir sama ("KK" dan "kk") akan menimpa file yang sama di penyimpanan
  const jalur = (Array.isArray(p.jalur) ? p.jalur[0] : p.jalur) as { syarat_berkas: string[] } | null;
  const ada = [...(jalur?.syarat_berkas ?? []), ...(p.berkas as { jenis: string }[]).map((b) => b.jenis)];
  const mirip = ada.find((j) => j !== nama && jenisAman(j) === jenisAman(nama));
  if (mirip) return gagal(`Sudah ada berkas "${mirip}". Pakai tombol di baris itu.`);
  return izinUnggah(sekolah.id, id, nama, tipe, ukuran, Object.keys(MIME));
}

export async function selesaiUnggahAdmin(id: string, jenis: string, path: string): Promise<Hasil> {
  const { sekolah, boleh, svc } = await wajibTulis();
  if (!boleh) return gagal(NONAKTIF);
  if (!UUID.test(id)) return gagal(TIDAK_ADA);
  const { data: p } = await svc.from("pendaftar").select("id").eq("id", id).eq("sekolah_id", sekolah.id).maybeSingle();
  if (!p) return gagal(TIDAK_ADA);
  const r = await periksaDanCatat(sekolah.id, id, jenis.trim().slice(0, 80), path);
  if (r.ok) { await terimaLangsung(sekolah.id, { id }); segarkan(id); }
  return r;
}

export async function hapusBerkas(berkasId: string): Promise<Hasil> {
  const { sekolah, boleh, svc } = await wajibTulis();
  if (!boleh) return gagal(NONAKTIF);
  if (!UUID.test(berkasId)) return gagal("Berkas tidak ditemukan.");
  const { data: b } = await svc.from("berkas").select("path,pendaftar_id").eq("id", berkasId).eq("sekolah_id", sekolah.id).maybeSingle();
  if (!b) return gagal("Berkas tidak ditemukan.");
  const { error: e1 } = await svc.storage.from("berkas").remove([b.path]);
  if (e1) return gagal("Gagal menghapus berkas. Coba lagi.");
  const { error } = await svc.from("berkas").delete().eq("id", berkasId).eq("sekolah_id", sekolah.id);
  if (error) return gagal("Gagal menghapus berkas. Coba lagi.");
  segarkan(b.pendaftar_id);
  return { ok: true };
}
