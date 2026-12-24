// Identitas aplikasi di satu tempat.
export const NAMA_APP = "SPMB Zone";
export const NOMOR_WA = "6285701005745"; // bantuan, kritik & saran

/** Host aplikasi tanpa protokol, untuk contoh alamat halaman sekolah. */
export const HOST_APP = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://spmbz.web.id").replace(/^https?:\/\//, "").replace(/\/$/, "");

export const linkWaBantuan = (pesan: string) => `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(pesan)}`;

export const PESAN_WA = {
  umum: `Halo, saya ada kendala di aplikasi ${NAMA_APP}: `,
  sekolah: `Halo, saya admin sekolah pengguna ${NAMA_APP}. Saya ada kendala: `,
  harga: `Halo, saya ingin tahu harga paket ${NAMA_APP} untuk sekolah kami.`,
  saran: `Halo, saya punya kritik/saran untuk ${NAMA_APP}: `,
};

export const TAGLINE = "Web SPMB Custom untuk sekolah anda";
export const TIKTOK = "https://www.tiktok.com/@pak.choyy";

/** Link WhatsApp ke admin sekolah (untuk follow up dari halaman pemilik). `wa` boleh 08xx atau 62xx. */
export function linkWaSekolah(wa: string | null | undefined, pesan: string): string | null {
  const d = (wa ?? "").replace(/\D/g, "").replace(/^0/, "62");
  return /^[0-9]{9,15}$/.test(d) ? `https://wa.me/${d}?text=${encodeURIComponent(pesan)}` : null;
}

/** Pesan pembuka follow up, disesuaikan dengan status langganan sekolah. */
export function pesanFollowUp(nama: string, status: string): string {
  if (status === "aktif") return `Halo, kami dari ${NAMA_APP}. Terima kasih sudah berlangganan untuk ${nama}. Ada yang bisa kami bantu?`;
  if (status === "trial") return `Halo, kami dari ${NAMA_APP}. Masa coba gratis ${nama} sedang berjalan. Ada kendala atau yang ingin ditanyakan?`;
  return `Halo, kami dari ${NAMA_APP}. Masa coba ${nama} sudah berakhir. Apakah ada kendala, atau ingin kami bantu melanjutkan ke paket tahunan?`;
}

/** Lama masa coba sekolah baru (hari). */
export const HARI_TRIAL = 14;
