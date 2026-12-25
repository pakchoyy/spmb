import "server-only";
import type { Pengingat } from "@/components/pengingat-langganan";

type St = { status: string; trial_until: string; active_until: string | null; dibatalkan?: boolean; dinonaktifkan?: boolean };

/** Isi pengingat: trial mulai sisa 5 hari, langganan mulai sisa 30 hari, dan sesudah habis. */
export function pengingatLangganan(st: St | null): Pengingat | null {
  if (!st) return null;
  if (st.dibatalkan || st.dinonaktifkan) return { habis: true, judul: "Akun sekolah dinonaktifkan", teks: "Hubungi kami untuk mengaktifkan kembali." };
  const nama = st.active_until ? "Langganan" : "Masa coba";
  if (st.status === "tenggang" || st.status === "nonaktif")
    return { habis: true, judul: `${nama} sudah habis`, teks: "Pendaftaran tutup sementara. Data tetap aman. Ketuk untuk mengaktifkan lagi." };
  const sisa = Math.ceil((new Date(st.active_until ?? st.trial_until).getTime() - Date.now()) / 86400000);
  if (sisa > (st.active_until ? 30 : 5)) return null;
  return { habis: false, judul: sisa <= 1 ? `${nama} habis dalam 24 jam` : `${nama} tinggal ${sisa} hari`, teks: "Setelah itu orang tua tidak bisa mendaftar. Ketuk untuk melihat paket." };
}
