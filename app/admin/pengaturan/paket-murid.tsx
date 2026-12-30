import { ListPlus } from "lucide-react";

/** Tawaran memasang semua isian yang dibutuhkan Dapodik. Hilang setelah lengkap. */
export default function PaketMurid({ kurang, pending, pasang }: { kurang: number; pending?: boolean; pasang: () => void }) {
  if (!kurang) return null;
  return (
    <div className="space-y-2 rounded-2xl bg-[var(--biru-muda)] p-3">
      <p className="font-bold">Paket data murid (Dapodik)</p>
      <p className="text-sm text-neutral-700">Tambah {kurang} isian sekaligus: NIK, No. KK, alamat, dan data orang tua. Isian yang sudah ada tidak berubah.</p>
      <button type="button" className="btn btn-pil bg-white text-[var(--biru)]" disabled={pending} onClick={pasang}><ListPlus className="size-4" aria-hidden />Pasang paket</button>
    </div>
  );
}
