"use client";

import { useEffect } from "react";

/** Pengingat isian yang belum disimpan, plus konfirmasi saat pindah halaman atau menutup tab. */
export default function BelumSimpan({ kotor, tombol }: { kotor: boolean; tombol: string }) {
  useEffect(() => {
    if (!kotor) return;
    const tutup = (e: BeforeUnloadEvent) => e.preventDefault();
    const klik = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.pathname === location.pathname || a.origin !== location.origin) return;
      if (!confirm("Isian belum disimpan. Tetap pindah halaman?")) { e.preventDefault(); e.stopPropagation(); }
    };
    addEventListener("beforeunload", tutup);
    document.addEventListener("click", klik, true);
    return () => { removeEventListener("beforeunload", tutup); document.removeEventListener("click", klik, true); };
  }, [kotor]);
  return kotor ? <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">Belum disimpan. Tekan &ldquo;{tombol}&rdquo;.</p> : null;
}
