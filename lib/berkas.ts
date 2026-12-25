export const MAKS_BYTE = 2 * 1024 * 1024; // dikunci 2 MB, sama dengan bucket
export const MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
};

/** Satu tahap di garis waktu SPMB (tanggal format YYYY-MM-DD). */
export type Jadwal = { judul: string; mulai: string; selesai: string | null };
/** Satu prestasi siswa; foto di bucket sekolah-aset. */
/** Kepala sekolah; foto di bucket sekolah-aset. */
export type Kepsek = { nama: string; sambutan: string; foto: string | null };
export type Prestasi = { judul: string; nama: string; ket: string; foto: string | null };

export type SekolahPublik = {
  slug: string;
  nama: string;
  alamat: string | null;
  logo_path: string | null;
  banner_path: string | null;
  banner_atur?: { x: number; y: number; z: number };
  keunggulan: string[];
  visi?: string | null;
  misi?: string[];
  kepsek?: Kepsek | null;
  kontak_wa: string | null;
  peta_url: string | null;
  instagram: string | null;
  galeri: string[];
  warna_aksen: string;
  format_berkas: string[];
  status: "trial" | "aktif" | "tenggang" | "nonaktif";
  terverifikasi?: boolean;
  akreditasi?: string | null;
  jumlah?: number | null;
  jadwal?: Jadwal[];
  prestasi?: Prestasi[];
  prestasi_gerak?: boolean;
  jalur: { id: string; nama: string; kuota: number | null; sisa?: number | null; buka: string | null; tutup: string | null; syarat_berkas: string[] }[];
  form: { id: string; label: string; tipe: "teks" | "angka" | "tanggal" | "pilihan" | "paragraf"; opsi: string[] | null; wajib: boolean }[];
};

export const PESAN_ERROR: Record<string, string> = {
  pendaftaran_ditutup: "Pendaftaran sekolah ini sedang ditutup.",
  terlalu_banyak: "Terlalu banyak pendaftaran dari perangkat ini. Coba lagi satu jam lagi.",
  jalur_tutup: "Jalur yang dipilih belum dibuka atau sudah ditutup.",
  kuota_penuh: "Kuota jalur yang dipilih sudah penuh.",
  jalur_wajib: "Pilih jalur pendaftaran.",
  jalur_tidak_valid: "Jalur yang dipilih tidak valid.",
  perlu_persetujuan: "Centang persetujuan privasi untuk melanjutkan.",
  wa_tidak_valid: "Isi nomor WhatsApp yang benar, contoh 081234567890.",
  tanggal_lahir_tidak_valid: "Tanggal lahir tidak valid.",
};
export const pesanError = (m?: string) => PESAN_ERROR[m ?? ""] ?? "Terjadi kesalahan. Coba lagi.";

const TARGET_BYTE = 350 * 1024; // supaya penyimpanan sekolah tidak cepat penuh

/**
 * Ubah gambar ke JPEG sampai muat `target` byte (atau sekecil mungkin).
 * Mutu diturunkan dulu, ukuran belakangan, supaya tulisan kecil di KK/akta tetap terbaca.
 */
export async function keJpeg(sumber: ImageBitmap | HTMLCanvasElement, target: number): Promise<{ blob: Blob; w: number; h: number }> {
  let hasil: { blob: Blob; w: number; h: number } | null = null;
  for (const [sisi, mutu] of [[1600, 0.75], [1600, 0.6], [1600, 0.5], [1280, 0.5], [1024, 0.5], [900, 0.35]]) {
    const skala = Math.min(1, sisi / Math.max(sumber.width, sumber.height));
    const c = document.createElement("canvas");
    c.width = Math.round(sumber.width * skala);
    c.height = Math.round(sumber.height * skala);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; // bagian transparan jadi putih, bukan hitam
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(sumber, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", mutu));
    if (blob) hasil = { blob, w: c.width, h: c.height };
    if (blob && blob.size <= target) break;
  }
  if (!hasil) throw new Error("Berkas tidak bisa dikecilkan. Coba foto ulang.");
  return hasil;
}

/** Foto dan PDF ukuran berapa pun dikecilkan di browser sebelum dikirim. */
export async function kompres(file: File): Promise<File> {
  if (file.type === "application/pdf") {
    if (file.size <= 300 * 1024) return file;
    try {
      const kecil = await (await import("@/lib/kompres-pdf")).kompresPdf(file);
      return kecil.size < file.size ? kecil : file;
    } catch (e) {
      if (file.size <= MAKS_BYTE) return file; // tetap muat apa adanya
      if (e instanceof Error && e.message.startsWith("Halaman PDF")) throw e;
      throw new Error("PDF ini tidak bisa dibuka. Foto dokumennya saja.");
    }
  }
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) {
    // format yang tidak bisa dibaca browser (mis. HEIC di sebagian HP)
    if (file.size <= MAKS_BYTE) return file;
    throw new Error("Foto ini tidak bisa dibaca. Pakai tombol Ambil foto, atau kirim tangkapan layarnya.");
  }
  const { blob } = await keJpeg(bmp, TARGET_BYTE);
  bmp.close();
  if (blob.size >= file.size && file.size <= MAKS_BYTE) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

/** URL publik aset sekolah (logo, banner, galeri) dari bucket `sekolah-aset`. */
export const urlAset = (path: string | null | undefined) =>
  !path ? null
    // aset bawaan sekolah contoh, disajikan dari public/demo/
    : /^\/demo\/[a-z0-9-]+\.(png|webp|jpg)$/.test(path) ? path
    : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/sekolah-aset/${path}`;

/** "0812-3456-7890" / "+62 812…" -> "628123456890"; null bila bukan nomor wajar (9–15 digit). */
export function normalWa(mentah: string): string | null {
  const d = mentah.replace(/\D/g, "").replace(/^0/, "62");
  return /^[0-9]{9,15}$/.test(d) ? d : null;
}
