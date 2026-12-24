"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Galat } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { hapusPendaftar } from "../kelola-actions";

export default function HapusPendaftar({ id, nama }: { id: string; nama: string }) {
  const router = useRouter();
  const { pending, galat, jalankan } = useAksi();
  return (
    <section className="space-y-2 print:hidden">
      <button type="button" disabled={pending} className="btn w-full border-2 border-red-200 bg-white text-red-700"
        onClick={() => confirm(`Hapus ${nama} beserta semua berkasnya? Data tidak bisa dikembalikan.`) && jalankan(() => hapusPendaftar(id), () => router.replace("/admin"))}>
        <Trash2 className="size-4" aria-hidden />{pending ? "Menghapus…" : "Hapus pendaftar"}
      </button>
      <Galat>{galat}</Galat>
    </section>
  );
}
