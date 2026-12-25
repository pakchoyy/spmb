"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useAksi } from "@/components/aksi";
import { TombolIkon } from "@/components/tombol-ikon";
import { hapusPendaftar } from "./kelola-actions";

/** Hapus satu pendaftar langsung dari daftar. Pesan gagal tampil sebagai toast. */
export default function HapusIkon({ id, nama, nomor }: { id: string; nama: string; nomor: string }) {
  const router = useRouter();
  const { pending, jalankan } = useAksi();
  return (
    <TombolIkon ikon={Trash2} bahaya label={`Hapus ${nama}`} disabled={pending}
      onClick={() => confirm(`Hapus ${nama} (${nomor}) beserta semua berkasnya? Data tidak bisa dikembalikan.`) && jalankan(() => hapusPendaftar(id), () => router.refresh())} />
  );
}
