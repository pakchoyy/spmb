/** Harga coret bila pemilik belum mengisinya. Diubah di Super, Pengaturan harga; isi 0 untuk menghilangkan. */
export const CORET_BAWAAN = 125000;

/** Harga paket. Harga coret tampil terus, kecuali diberi tanggal berakhir yang sudah lewat. */
export type HargaPaket = { harga: number; coret: number | null; promoSampai: string | null };

export function hargaTampil(p: { harga_paket: number | null; harga_coret: number | null; promo_sampai: string | null } | null): HargaPaket | null {
  if (!p?.harga_paket) return null;
  const coret = p.harga_coret ?? CORET_BAWAAN;
  const aktif = coret > p.harga_paket && (!p.promo_sampai || new Date(p.promo_sampai).getTime() > Date.now());
  return { harga: p.harga_paket, coret: aktif ? coret : null, promoSampai: aktif ? p.promo_sampai : null };
}

export const rupiahHarga = (n: number) => `Rp${n.toLocaleString("id-ID")}`;
export const tglPromo = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
/** Harga setahun dibagi 12, dibulatkan ke atas ke ratusan supaya tidak menjanjikan lebih murah dari aslinya. */
export const perBulan = (setahun: number) => rupiahHarga(Math.ceil(setahun / 12 / 100) * 100);
