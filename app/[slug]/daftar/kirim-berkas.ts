import { kompres, MAKS_BYTE, MIME } from "@/lib/berkas";
import { mintaUnggah, selesaiUnggah, unggahBerkas } from "./actions";

/** Kecilkan foto dan pastikan berkas bisa diterima, sebelum dikirim. Melempar Error berisi pesan untuk orang tua. */
export async function siapkanBerkas(f: File, format: string[]): Promise<File> {
  const kecil = await kompres(f);
  if (!format.some((x) => MIME[x] === kecil.type)) throw new Error(`Format berkas harus ${format.join(", ").toUpperCase()}.`);
  if (kecil.size > MAKS_BYTE) throw new Error("Berkas terlalu besar. Foto dokumennya saja.");
  return kecil;
}

/** 1) izin dari server  2) kirim langsung ke Storage  3) server memeriksa & mencatat. */
export async function kirimBerkas(slug: string, nomor: string, tglLahir: string, jenis: string, kecil: File) {
  const izin = await mintaUnggah(slug, nomor, tglLahir, jenis, kecil.type, kecil.size);
  if (!izin.ok) throw new Error(izin.pesan);
  // pustaka Supabase (±60 KB) baru dimuat saat ada berkas yang dikirim
  const { supabaseBrowser } = await import("@/lib/supabase/browser");
  const { error: up } = await supabaseBrowser().storage.from("berkas")
    .uploadToSignedUrl(izin.path, izin.token, kecil, { contentType: kecil.type, upsert: true })
    .catch(() => ({ error: new Error("jaringan") }));
  let r: { ok: true } | { ok: false; pesan: string };
  if (!up) r = await selesaiUnggah(slug, nomor, tglLahir, jenis, izin.path);
  else {
    // cadangan: kirim lewat server seperti sebelumnya
    const fd = new FormData();
    fd.set("file", kecil);
    r = await unggahBerkas(slug, nomor, tglLahir, jenis, fd);
  }
  if (!r.ok) throw new Error(r.pesan);
}
