"use server";

import { revalidatePath } from "next/cache";
import { wajibAdmin } from "@/lib/sekolah-saya";
import { supabaseService } from "@/lib/supabase/admin";
import type { Jadwal, Kepsek, Prestasi } from "@/lib/berkas";
import { PAKET_MURID, paketKurang } from "@/lib/dapodik";

type Hasil = { ok: true } | { ok: false; pesan: string };
const gagal = (pesan: string): Hasil => ({ ok: false, pesan });

const PESAN: Record<string, string> = {
  jalur_terkunci: "Jalur ini sudah punya pendaftar, jadi perubahan ini ditolak. Matikan centang Aktif kalau tidak dipakai lagi.",
  periode_tidak_valid: "Tanggal tutup harus setelah tanggal buka.",
  galeri_penuh: "Galeri sudah penuh. Hapus satu foto dulu.",
  "23505": "Data ini sudah ada.",
};
// RLS menolak tulis saat langganan tenggang atau nonaktif; pesan dibuat ramah.
// Kode 42501 juga dipakai untuk izin kolom yang kurang ("permission denied"); itu bukan soal langganan.
const NONAKTIF = "Langganan Anda tidak aktif, data hanya bisa dibaca.";
const pesanDb = (e: { message: string; code?: string }) => {
  if (e.code === "42501" && !/row-level security/i.test(e.message)) console.error("izin database kurang:", e.message);
  return PESAN[e.message] ?? PESAN[e.code ?? ""] ?? (e.code === "42501" && /row-level security/i.test(e.message) ? NONAKTIF : "Gagal menyimpan. Coba lagi, atau hubungi kami lewat WA.");
};

const tampilkan = (slug: string) => { revalidatePath(`/${slug}`); revalidatePath(`/${slug}/cek-status`); revalidatePath(`/${slug}/daftar`); revalidatePath("/admin/pengaturan"); };

const bersih = (s: string, maks: number) => s.trim().slice(0, maks);
const nomorWa = (s: string) => s.replace(/[^\d+]/g, "").slice(0, 20);

export async function simpanProfil(f: {
  nama: string; alamat: string; warna: string; wa: string; peta: string; instagram: string;
  keunggulan: string[]; visi: string; misi: string[]; format: string[]; tampilKuota: boolean; tampilDiBeranda: boolean; tampilJumlah: boolean; akreditasi: string;
}): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  if (bersih(f.nama, 150).length < 3) return gagal("Isi nama sekolah.");
  if (!/^#[0-9a-fA-F]{6}$/.test(f.warna)) return gagal("Warna tidak valid.");
  if (f.peta && !/^https:\/\//.test(f.peta)) return gagal("Link peta harus diawali https://");
  const ig = f.instagram.trim().replace(/^@/, "");
  if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) return gagal("Nama Instagram tidak valid.");
  const keunggulan = f.keunggulan.map((k) => bersih(k, 120)).filter(Boolean).slice(0, 10);
  const misi = f.misi.map((k) => bersih(k, 200)).filter(Boolean).slice(0, 10);
  const format = f.format.filter((x) => ["pdf", "jpg", "png"].includes(x));
  if (!format.length) return gagal("Pilih minimal satu format berkas.");

  const { data: tersimpan, error } = await db.from("sekolah").update({
    nama: bersih(f.nama, 150), alamat: bersih(f.alamat, 300) || null, warna_aksen: f.warna,
    kontak_wa: nomorWa(f.wa) || null, peta_url: bersih(f.peta, 500) || null, instagram: ig || null,
    keunggulan, format_berkas: format, tampil_kuota: f.tampilKuota, tampil_di_beranda: f.tampilDiBeranda, tampil_jumlah: f.tampilJumlah,
    akreditasi: bersih(f.akreditasi, 40) || null,
  }).eq("id", sekolah.id).select("id");
  if (error?.message.includes("keunggulan")) return gagal("Keunggulan terlalu banyak. Kurangi dulu, lalu simpan lagi.");
  if (error) return gagal(pesanDb(error));
  // RLS tidak memberi galat saat langganan habis, hanya nol baris yang berubah
  if (!tersimpan?.length) return gagal(NONAKTIF);
  // Kolom visi/misi belum punya izin tulis untuk admin (0039). Hak admin sudah terbukti dari update di atas.
  const { error: ev } = await supabaseService().from("sekolah").update({ visi: bersih(f.visi, 500) || null, misi }).eq("id", sekolah.id);
  tampilkan(sekolah.slug);
  if (ev) { console.error("simpan visi/misi", ev.code, ev.message); if (f.visi.trim() || misi.length) return gagal("Profil tersimpan, tetapi visi dan misi belum bisa disimpan. Hubungi kami lewat WA."); }
  return { ok: true };
}

const TIPE = ["image/webp", "image/jpeg", "image/png"];

export async function unggahGambar(jenis: "logo" | "banner" | "galeri", form: FormData): Promise<Hasil> {
  const file = form.get("file");
  if (!(file instanceof File)) return gagal("Berkas tidak ditemukan.");
  if (!TIPE.includes(file.type)) return gagal("Gunakan gambar JPG, PNG, atau WebP.");
  if (file.size > 2 * 1024 * 1024) return gagal("Ukuran gambar maksimal 2 MB.");

  const { db, sekolah } = await wajibAdmin();
  const ext = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
  // nama unik per unggahan supaya cache browser dan CDN tidak menampilkan gambar lama
  const path = `${sekolah.id}/${jenis}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  let lama: string | null = null;
  let urutan = 1;
  if (jenis === "galeri") {
    const { count } = await db.from("galeri").select("id", { count: "exact", head: true });
    if ((count ?? 0) >= 12) return gagal(PESAN.galeri_penuh);
    const { data: akhir } = await db.from("galeri").select("urutan").order("urutan", { ascending: false }).limit(1).maybeSingle();
    urutan = (akhir?.urutan ?? 0) + 1;
  } else {
    const kolom = jenis === "logo" ? "logo_path" : "banner_path";
    const { data } = await db.from("sekolah").select(kolom).eq("id", sekolah.id).single();
    lama = (data as Record<string, string | null> | null)?.[kolom] ?? null;
  }

  const { error: up } = await db.storage.from("sekolah-aset").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (up) return gagal("Langganan Anda tidak aktif atau unggah gagal. Coba lagi.");

  const { error } = jenis === "galeri"
    ? await db.from("galeri").insert({ sekolah_id: sekolah.id, path, urutan })
    : await db.from("sekolah").update({ [jenis === "logo" ? "logo_path" : "banner_path"]: path }).eq("id", sekolah.id);
  if (error) { await db.storage.from("sekolah-aset").remove([path]); return gagal(pesanDb(error)); }
  if (lama) await db.storage.from("sekolah-aset").remove([lama]);
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function hapusGambar(jenis: "logo" | "banner" | "galeri", id?: string): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  let path: string | null = null;
  if (jenis === "galeri") {
    const { data } = await db.from("galeri").delete().eq("id", id ?? "").select("path").maybeSingle();
    path = data?.path ?? null;
  } else {
    const kolom = jenis === "logo" ? "logo_path" : "banner_path";
    const { data } = await db.from("sekolah").select(kolom).eq("id", sekolah.id).single();
    path = (data as Record<string, string | null> | null)?.[kolom] ?? null;
    const { error } = await db.from("sekolah").update({ [kolom]: null }).eq("id", sekolah.id);
    if (error) return gagal(pesanDb(error));
  }
  if (path) await db.storage.from("sekolah-aset").remove([path]);
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function simpanJalur(f: {
  id?: string; nama: string; aktif: boolean; kuota: string; buka: string; tutup: string; syarat: string[];
}): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  if (!["Reguler", "Domisili", "Afirmasi", "Prestasi", "Mutasi"].includes(f.nama)) return gagal("Nama jalur tidak valid.");
  const kuota = f.kuota.trim() === "" ? null : Number.parseInt(f.kuota, 10);
  if (kuota !== null && (!Number.isInteger(kuota) || kuota < 0)) return gagal("Kuota harus angka 0 atau lebih.");
  const syarat = [...new Set(f.syarat.map((s) => bersih(s, 60)).filter(Boolean))].slice(0, 15);
  const baris = { nama: f.nama, aktif: f.aktif, kuota, buka: f.buka || null, tutup: f.tutup || null, syarat_berkas: syarat };

  const { error } = f.id
    ? await db.from("jalur").update(baris).eq("id", f.id)
    : await db.from("jalur").insert({ ...baris, sekolah_id: sekolah.id });
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function hapusJalur(id: string): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const { error } = await db.from("jalur").delete().eq("id", id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function simpanField(f: {
  id?: string; label: string; tipe: string; opsi: string; wajib: boolean;
}): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const label = bersih(f.label, 80);
  if (!label) return gagal("Isi nama isian.");
  if (!["teks", "angka", "tanggal", "pilihan", "paragraf"].includes(f.tipe)) return gagal("Jenis isian tidak valid.");
  const opsi = f.tipe === "pilihan" ? [...new Set(f.opsi.split("\n").map((o) => bersih(o, 80)).filter(Boolean))].slice(0, 30) : null;
  if (f.tipe === "pilihan" && !opsi?.length) return gagal("Isi minimal satu pilihan (satu per baris).");

  if (f.id) {
    const { error } = await db.from("form_field").update({ label, tipe: f.tipe, opsi, wajib: f.wajib }).eq("id", f.id);
    if (error) return gagal(pesanDb(error));
  } else {
    const { data: akhir } = await db.from("form_field").select("urutan").order("urutan", { ascending: false }).limit(1).maybeSingle();
    const { error } = await db.from("form_field").insert({
      sekolah_id: sekolah.id, label, tipe: f.tipe, opsi, wajib: f.wajib, urutan: (akhir?.urutan ?? 0) + 1,
    });
    if (error) return gagal(pesanDb(error));
  }
  tampilkan(sekolah.slug);
  return { ok: true };
}

/** Tambahkan isian data murid (Dapodik) yang belum ada; isian yang sudah ada tidak diubah. */
export async function pasangPaketMurid(): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const { data: ada, error: e0 } = await db.from("form_field").select("label,urutan");
  if (e0) return gagal(pesanDb(e0));
  const akhir = Math.max(0, ...ada.map((f) => f.urutan as number));
  const baru = paketKurang(ada.map((f) => f.label as string)).map((label, i) => ({
    sekolah_id: sekolah.id, label, tipe: PAKET_MURID[label].tipe, opsi: PAKET_MURID[label].opsi ?? null, wajib: PAKET_MURID[label].wajib, urutan: akhir + i + 1,
  }));
  if (baru.length) {
    const { error } = await db.from("form_field").insert(baru);
    if (error) return gagal(pesanDb(error));
  }
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function hapusField(id: string): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const { error } = await db.from("form_field").delete().eq("id", id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

/** Tukar urutan dengan tetangganya; urutan dinormalkan 1..n supaya selalu unik. Hanya baris yang berubah yang ditulis. */
export async function geserField(id: string, arah: -1 | 1): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const { data } = await db.from("form_field").select("id,urutan").order("urutan").order("id");
  const isian = data ?? [];
  const i = isian.findIndex((f) => f.id === id), j = i + arah;
  if (i < 0 || j < 0 || j >= isian.length) return { ok: true };
  [isian[i], isian[j]] = [isian[j], isian[i]];
  for (const [n, f] of isian.entries()) {
    if (f.urutan === n + 1) continue;
    const { error } = await db.from("form_field").update({ urutan: n + 1 }).eq("id", f.id);
    if (error) return gagal(pesanDb(error));
  }
  tampilkan(sekolah.slug);
  return { ok: true };
}

/** Dipanggil saat QR diunduh: alamat dianggap sudah dibagikan. */
export async function kunciSlug(): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  await db.from("sekolah").update({ slug_dikunci: true }).eq("id", sekolah.id);
  return { ok: true };
}

const tanggal = (s: string | null | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);

export async function simpanJadwal(daftar: Jadwal[]): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const jadwal: Jadwal[] = [];
  for (const j of daftar.slice(0, 8)) {
    const judul = bersih(j.judul ?? "", 80), mulai = tanggal(j.mulai), selesai = tanggal(j.selesai);
    if (!judul && !mulai) continue;
    if (!judul || !mulai) return gagal("Setiap tahap perlu nama dan tanggal mulai.");
    if (selesai && selesai < mulai) return gagal(`Tanggal selesai "${judul}" harus setelah tanggal mulai.`);
    jadwal.push({ judul, mulai, selesai });
  }
  jadwal.sort((a, b) => a.mulai.localeCompare(b.mulai));
  const { error } = await db.from("sekolah").update({ jadwal }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

const ambilPrestasi = async (db: Awaited<ReturnType<typeof wajibAdmin>>["db"], id: string) =>
  ((await db.from("sekolah").select("prestasi").eq("id", id).single()).data?.prestasi ?? []) as Prestasi[];

/** Tambah prestasi, atau ubah yang ke-`i`. Tanpa foto baru, foto lama dipertahankan. */
export async function simpanPrestasi(form: FormData, i?: number): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const judul = bersih(String(form.get("judul") ?? ""), 60), nama = bersih(String(form.get("nama") ?? ""), 80);
  const ket = bersih(String(form.get("ket") ?? ""), 160);
  if (!judul || !nama) return gagal("Isi gelar prestasi dan nama siswa.");
  const daftar = await ambilPrestasi(db, sekolah.id);
  const lama = i === undefined ? null : daftar[i];
  if (i !== undefined && !lama) return gagal("Prestasi tidak ditemukan. Muat ulang halaman.");
  if (!lama && daftar.length >= 12) return gagal("Prestasi maksimal 12.");

  let foto = lama?.foto ?? null, baru: string | null = null;
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (!TIPE.includes(file.type)) return gagal("Gunakan gambar JPG, PNG, atau WebP.");
    if (file.size > 2 * 1024 * 1024) return gagal("Ukuran gambar maksimal 2 MB.");
    foto = baru = `${sekolah.id}/prestasi-${crypto.randomUUID().slice(0, 8)}.${file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"}`;
    const { error } = await db.storage.from("sekolah-aset").upload(baru, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) return gagal("Gagal mengunggah foto. Coba lagi.");
  }
  const isi = { judul, nama, ket, foto };
  const { error } = await db.from("sekolah").update({ prestasi: lama ? daftar.map((p, n) => (n === i ? isi : p)) : [...daftar, isi] }).eq("id", sekolah.id);
  if (error) { if (baru) await db.storage.from("sekolah-aset").remove([baru]); return gagal(pesanDb(error)); }
  if (baru && lama?.foto) await db.storage.from("sekolah-aset").remove([lama.foto]);
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function hapusPrestasi(i: number): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const daftar = await ambilPrestasi(db, sekolah.id);
  const p = daftar[i];
  if (!p) return gagal("Prestasi tidak ditemukan.");
  const { error } = await db.from("sekolah").update({ prestasi: daftar.filter((_, n) => n !== i) }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  if (p.foto) await db.storage.from("sekolah-aset").remove([p.foto]);
  tampilkan(sekolah.slug);
  return { ok: true };
}

export async function setPrestasiGerak(gerak: boolean): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const { error } = await db.from("sekolah").update({ prestasi_gerak: gerak }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

/** Tanggal pengumuman hasil (ISO) atau null agar hasil langsung terlihat. */
export async function simpanPengumuman(iso: string | null): Promise<Hasil> {
  const t = iso ? new Date(iso) : null;
  if (t && Number.isNaN(t.getTime())) return gagal("Tanggal tidak valid.");
  const { db, sekolah } = await wajibAdmin();
  const { error } = await db.from("sekolah").update({ umumkan_pada: t?.toISOString() ?? null }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  revalidatePath("/admin");
  return { ok: true };
}

export async function simpanDaftarUlang(f: { aktif: boolean; tenggat: string | null; info: string; isian: string[]; berkas: string[] }): Promise<Hasil> {
  const t = f.tenggat ? new Date(f.tenggat) : null;
  if (t && Number.isNaN(t.getTime())) return gagal("Tanggal batas tidak valid.");
  const daftar = (xs: string[], maks: number) => [...new Set(xs.map((x) => bersih(x, 60)).filter(Boolean))].slice(0, maks);
  const { db, sekolah } = await wajibAdmin();
  const { data: s } = await db.from("sekolah").select("daftar_ulang").eq("id", sekolah.id).single();
  // membuka daftar ulang berarti sekolah memakai seleksi, bukan "langsung diterima"
  const langsung = !f.aktif && !!(s?.daftar_ulang as { langsung?: boolean } | null)?.langsung;
  const nilai = { ...(s?.daftar_ulang as object | null), aktif: f.aktif, langsung, tenggat: t?.toISOString() ?? null, info: bersih(f.info, 800), isian: daftar(f.isian, 10), berkas: daftar(f.berkas, 8) };
  const { error } = await db.from("sekolah").update({ daftar_ulang: nilai }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

/** Link undangan grup atau saluran WhatsApp. null = tidak valid, "" = kosong. */
function linkGrup(v: string): string | null {
  const t = v.trim().replace(/^(https?:\/\/)?(www\.)?/i, "");
  if (!t) return "";
  return /^(chat\.whatsapp\.com|whatsapp\.com\/channel)\/[\w-]{8,60}(\?[\w=&%.-]*)?$/i.test(t) ? `https://${t}` : null;
}

export type IsiLangsung = { berkas: string[]; biodata: string[]; kuota: string; buka: string; tutup: string };
type Mode = { aktif?: boolean; langsung?: boolean; jalur_lama?: string[] };

/**
 * Cara penerimaan: langsung diterima setelah berkas lengkap, atau seleksi oleh admin.
 * Langsung diterima selalu memakai satu jalur, "Reguler"; jalur lain dimatikan dan
 * dihidupkan lagi saat kembali ke seleksi (daftar_ulang.jalur_lama).
 */
export async function simpanMode(langsung: boolean, grup: string, isi?: IsiLangsung): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const link = linkGrup(grup);
  if (link === null) return gagal("Link grup tidak valid. Contoh: https://chat.whatsapp.com/AbCd1234");
  const kuota = isi?.kuota.trim() ? Number.parseInt(isi.kuota, 10) : null;
  if (kuota !== null && !(kuota >= 0)) return gagal("Kuota harus angka 0 atau lebih.");
  const { data: s } = await db.from("sekolah").select("daftar_ulang").eq("id", sekolah.id).single();
  const { data: jalur, error: ej } = await db.from("jalur").select("id,nama,aktif,buka,tutup,kuota");
  if (!s || ej) return gagal("Gagal menyimpan. Coba lagi.");
  const { jalur_lama, ...lama } = (s.daftar_ulang ?? {}) as Mode;
  let simpanLama = jalur_lama;

  if (langsung && isi) {
    const syarat = [...new Set(isi.berkas.map((x) => bersih(String(x), 60)).filter(Boolean))].slice(0, 15);
    const reguler = jalur.find((j) => j.nama === "Reguler");
    const waktu = (v: string | null) => (v ? new Date(v).getTime() : null);
    const berubah = !reguler || reguler.kuota !== kuota || waktu(reguler.buka) !== waktu(isi.buka || null) || waktu(reguler.tutup) !== waktu(isi.tutup || null);
    const nilai = { aktif: true, syarat_berkas: syarat, ...(berubah ? { kuota, buka: isi.buka || null, tutup: isi.tutup || null } : {}) };
    const { error } = reguler
      ? await db.from("jalur").update(nilai).eq("id", reguler.id)
      : await db.from("jalur").insert({ sekolah_id: sekolah.id, nama: "Reguler", ...nilai });
    if (error) return gagal(pesanDb(error));
    const mati = jalur.filter((j) => j.aktif && j.nama !== "Reguler").map((j) => j.id as string);
    if (mati.length) {
      simpanLama = jalur_lama ?? jalur.filter((j) => j.aktif).map((j) => j.id as string);
      const { error: e } = await db.from("jalur").update({ aktif: false }).in("id", mati);
      if (e) return gagal(pesanDb(e));
    }

    // urutan di layar = urutan di formulir; isian lama tetap memakai jenis dan pilihannya
    const label = [...new Set(isi.biodata.map((x) => bersih(String(x), 80)).filter(Boolean))].slice(0, 45);
    const { data: ada, error: e0 } = await db.from("form_field").select("id,label,urutan");
    if (e0) return gagal(pesanDb(e0));
    const cari = (l: string) => ada.find((f) => f.label === l) ?? (l === "Nama bapak" ? ada.find((f) => f.label === "Nama ayah") : undefined);
    const tetap = label.map(cari);
    const buang = ada.filter((f) => !tetap.includes(f)).map((f) => f.id);
    if (buang.length) {
      const { error } = await db.from("form_field").delete().in("id", buang);
      if (error) return gagal(pesanDb(error));
    }
    const hasil = await Promise.all(label.map((l, n) => {
      const f = tetap[n], urutan = n + 1;
      if (f) return f.label === l && f.urutan === urutan ? { error: null } : db.from("form_field").update({ label: l, urutan }).eq("id", f.id);
      return db.from("form_field").insert({
        sekolah_id: sekolah.id, label: l, tipe: PAKET_MURID[l]?.tipe ?? "teks",
        opsi: PAKET_MURID[l]?.opsi ?? null, wajib: PAKET_MURID[l]?.wajib ?? true, urutan,
      });
    }));
    const salah = hasil.find((h) => h.error)?.error;
    if (salah) return gagal(pesanDb(salah));
  }

  if (!langsung && jalur_lama?.length) {
    const { error } = await db.from("jalur").update({ aktif: true }).in("id", jalur_lama);
    const reguler = jalur.find((j) => j.nama === "Reguler" && !jalur_lama.includes(j.id));
    const { error: e2 } = reguler ? await db.from("jalur").update({ aktif: false }).eq("id", reguler.id) : { error: null };
    if (error || e2) return gagal(pesanDb((error ?? e2)!));
    simpanLama = undefined;
  }

  const du = { ...lama, langsung, grup: link, ...(langsung ? { aktif: false } : {}), ...(simpanLama ? { jalur_lama: simpanLama } : {}) };
  const { error } = await db.from("sekolah").update({ daftar_ulang: du, ...(langsung ? { umumkan_pada: null } : {}) }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  revalidatePath("/admin");
  return { ok: true };
}

/** Titik fokus (x,y 0–100) dan perbesaran (z 100–250) banner di halaman sekolah. */
export async function simpanBannerAtur(a: { x: number; y: number; z: number }): Promise<Hasil> {
  const batas = (v: number, min: number, maks: number) => Math.round(Math.min(maks, Math.max(min, Number(v) || 0)));
  const nilai = { x: batas(a.x, 0, 100), y: batas(a.y, 0, 100), z: batas(a.z, 100, 250) };
  const { db, sekolah } = await wajibAdmin();
  const { error } = await db.from("sekolah").update({ banner_atur: nilai }).eq("id", sekolah.id);
  if (error) return gagal(pesanDb(error));
  tampilkan(sekolah.slug);
  return { ok: true };
}

/** Simpan nama, sambutan, dan (opsional) foto kepala sekolah. Tanpa foto baru, foto lama dipertahankan. */
export async function simpanKepsek(form: FormData): Promise<Hasil> {
  const { db, sekolah } = await wajibAdmin();
  const nama = bersih(String(form.get("nama") ?? ""), 100), sambutan = bersih(String(form.get("sambutan") ?? ""), 600);
  const hapusFoto = form.get("hapusFoto") === "1";
  // Izin tulis per kolom bisa belum diberikan untuk kepsek (0040): hak dicek di sini, lalu disimpan lewat server.
  const { data: boleh, error: eb } = await db.rpc("bisa_tulis", { p_sekolah: sekolah.id });
  if (eb) return gagal(pesanDb(eb));
  if (!boleh) return gagal(NONAKTIF);
  const { data: s, error: e0 } = await db.from("sekolah").select("kepsek").eq("id", sekolah.id).single();
  if (e0) return gagal(/kepsek/.test(e0.message) ? "Fitur kepala sekolah belum aktif. Hubungi pengelola SPMB Zone." : pesanDb(e0));
  const lama = (s?.kepsek ?? null) as Kepsek | null;

  let foto = hapusFoto ? null : lama?.foto ?? null, baru: string | null = null;
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (!TIPE.includes(file.type)) return gagal("Gunakan gambar JPG, PNG, atau WebP.");
    if (file.size > 2 * 1024 * 1024) return gagal("Ukuran gambar maksimal 2 MB.");
    foto = baru = `${sekolah.id}/kepsek-${crypto.randomUUID().slice(0, 8)}.${file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"}`;
    const { error } = await db.storage.from("sekolah-aset").upload(baru, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) return gagal("Gagal mengunggah foto. Coba lagi.");
  }
  const isi: Kepsek | null = nama || sambutan || foto ? { nama, sambutan, foto } : null;
  const { error } = await supabaseService().from("sekolah").update({ kepsek: isi }).eq("id", sekolah.id);
  if (error) { if (baru) await db.storage.from("sekolah-aset").remove([baru]); return gagal(pesanDb(error)); }
  if (lama?.foto && lama.foto !== foto) await db.storage.from("sekolah-aset").remove([lama.foto]);
  tampilkan(sekolah.slug);
  return { ok: true };
}
