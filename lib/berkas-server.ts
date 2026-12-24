import "server-only";
import { supabaseService } from "@/lib/supabase/admin";
import { MAKS_BYTE, MIME } from "@/lib/berkas";

export type Izin = { ok: true; path: string; token: string } | { ok: false; pesan: string };
type Hasil = { ok: true } | { ok: false; pesan: string };

export const jenisAman = (jenis: string) => jenis.replace(/[^a-z0-9]+/gi, "-").toLowerCase();

/** Izin unggah sekali pakai. Pemanggil wajib sudah memastikan pendaftar milik sekolah ini. */
export async function izinUnggah(sekolahId: string, pendaftarId: string, jenis: string, tipe: string, ukuran: number, format: string[]): Promise<Izin> {
  if (!(ukuran > 0 && ukuran <= MAKS_BYTE)) return { ok: false, pesan: "Ukuran berkas maksimal 2 MB." };
  const ext = Object.keys(MIME).find((e) => MIME[e] === tipe);
  if (!ext || !format.includes(ext)) return { ok: false, pesan: `Format berkas harus ${format.join(", ").toUpperCase()}.` };
  const path = `${sekolahId}/${pendaftarId}/${jenisAman(jenis)}.${ext}`;
  const { data, error } = await supabaseService().storage.from("berkas").createSignedUploadUrl(path, { upsert: true });
  if (error || !data) return { ok: false, pesan: "Unggah gagal. Coba lagi." };
  return { ok: true, path, token: data.token };
}

/** Setelah berkas sampai di Storage: periksa isinya (8 byte pertama saja) lalu catat. */
export async function periksaDanCatat(sekolahId: string, pendaftarId: string, jenis: string, path: string): Promise<Hasil> {
  const svc = supabaseService();
  const folder = `${sekolahId}/${pendaftarId}`;
  const awalan = `${folder}/${jenisAman(jenis)}.`;
  const ext = path.slice(awalan.length);
  if (!path.startsWith(awalan) || !Object.keys(MIME).includes(ext)) return { ok: false, pesan: "Berkas tidak valid." };

  // ukuran dari metadata Storage, isi dicek lewat 8 byte pertama (Range) supaya tidak mengunduh seluruh file
  const nama = `${jenisAman(jenis)}.${ext}`;
  const { data: daftar } = await svc.storage.from("berkas").list(folder, { search: nama });
  const obj = daftar?.find((o) => o.name === nama);
  const ukuran = Number((obj?.metadata as { size?: number } | undefined)?.size ?? 0);
  if (!obj || ukuran <= 0) return { ok: false, pesan: "Berkas belum terkirim. Coba lagi." };
  const { data: tanda } = await svc.storage.from("berkas").createSignedUrl(path, 60);
  const awal = tanda ? new Uint8Array(await (await fetch(tanda.signedUrl, { headers: { Range: "bytes=0-7" } })).arrayBuffer()) : new Uint8Array();
  const cocok = ext === "pdf" ? String.fromCharCode(...awal.slice(0, 4)) === "%PDF"
    : ext === "png" ? awal[0] === 0x89 && awal[1] === 0x50 && awal[2] === 0x4e && awal[3] === 0x47
    : awal[0] === 0xff && awal[1] === 0xd8;
  if (!cocok) {
    await svc.storage.from("berkas").remove([path]);
    return { ok: false, pesan: "Berkas rusak atau bukan PDF/JPG/PNG. Coba foto ulang." };
  }

  const { data: lama, error } = await svc.rpc("catat_berkas", { p_pendaftar: pendaftarId, p_jenis: jenis, p_path: path, p_ukuran: ukuran });
  if (error) return { ok: false, pesan: "Unggah gagal. Coba lagi." };
  if (lama && lama !== path) await svc.storage.from("berkas").remove([lama as string]);
  return { ok: true };
}

/**
 * Mode "Langsung diterima" (sekolah.daftar_ulang.langsung): status Baru jadi Diterima begitu semua syarat berkas lengkap.
 * Aman dipanggil berulang; status yang sudah ditetapkan admin tidak disentuh.
 */
export async function terimaLangsung(sekolahId: string, cari: { id: string } | { nomor: string }) {
  const svc = supabaseService();
  const [k, v] = Object.entries(cari)[0];
  const { data: p } = await svc.from("pendaftar").select("id,status,jalur(syarat_berkas),berkas(jenis)")
    .eq(k, v).eq("sekolah_id", sekolahId).maybeSingle();
  if (!p || p.status !== "Baru") return;
  const { data: s } = await svc.from("sekolah").select("daftar_ulang").eq("id", sekolahId).maybeSingle();
  if (!(s?.daftar_ulang as { langsung?: boolean } | null)?.langsung) return;
  const jalur = (Array.isArray(p.jalur) ? p.jalur[0] : p.jalur) as { syarat_berkas: string[] } | null;
  const ada = (p.berkas as { jenis: string }[]).map((b) => b.jenis);
  if (!(jalur?.syarat_berkas ?? []).every((j) => ada.includes(j))) return;
  await svc.from("pendaftar").update({ status: "Diterima" }).eq("id", p.id).eq("status", "Baru");
}
