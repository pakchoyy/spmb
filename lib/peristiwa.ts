const NAMA: Record<string, string> = {
  kode_dibuat: "Kode dibuat", kode_dipakai: "Kode dipakai", komisi_dicairkan: "Komisi dicairkan", komisi_diubah: "Nominal komisi diubah",
  pemilik_beri_masa_aktif: "Masa aktif ditambah", pemilik_ganti_email: "Email admin diganti", token_aktivasi_diganti: "Tautan aktivasi diganti",
};
/** Nama peristiwa di catatan langganan dalam bahasa sehari-hari. */
export const namaPeristiwa = (p: string) => NAMA[p] ?? (p.replace(/^pemilik_/, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()));
