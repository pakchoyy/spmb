"use client";

import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useAksi } from "@/components/aksi";
import { ubahStatusMassal } from "./actions";

/** Terima satu anak langsung dari daftar. Hanya ditampilkan untuk status Baru yang berkasnya lengkap. */
export default function Terima({ id, nama }: { id: string; nama: string }) {
  const router = useRouter();
  const { pending, jalankan } = useAksi();
  return (
    <button type="button" disabled={pending} aria-label={`Terima ${nama}`}
      className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--mint-muda)] text-sm font-bold text-[#0b6b52] transition active:scale-95 disabled:opacity-50 print:hidden"
      onClick={() => confirm(`Terima ${nama}? Orang tua melihat hasilnya di Cek status (kalau ada jadwal pengumuman, setelah tanggal itu).`) && jalankan(() => ubahStatusMassal([id], "Diterima", ""), () => router.refresh())}>
      <Check className="size-5" aria-hidden />{pending ? "Menyimpan…" : "Terima"}
    </button>
  );
}
