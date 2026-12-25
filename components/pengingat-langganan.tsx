"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Hourglass } from "lucide-react";

export type Pengingat = { judul: string; teks: string; habis: boolean };

/** Pengingat masa aktif di semua halaman admin, kecuali Langganan yang sudah menjelaskannya. */
export default function PengingatLangganan({ p }: { p: Pengingat }) {
  if (usePathname().startsWith("/admin/langganan")) return null;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-4 lg:max-w-3xl print:hidden">
      <Link href="/admin/langganan" className={`flex items-center gap-3 rounded-2xl p-4 ${p.habis ? "bg-[var(--oranye-muda)] text-[#8f3614]" : "bg-[var(--kuning-muda)] text-[#6f4800]"}`}>
        <Hourglass className="size-6 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1"><b className="block">{p.judul}</b><span className="block text-sm">{p.teks}</span></span>
        <ChevronRight className="size-5 shrink-0" aria-hidden />
      </Link>
    </div>
  );
}
