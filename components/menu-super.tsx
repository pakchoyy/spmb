"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, MessageSquareText, School, Settings, Star } from "lucide-react";
import { Logo } from "./logo";

/** Menu pemilik: bawah di HP, bilah kiri di layar lebar. */
export default function MenuSuper({ masukan }: { masukan: number }) {
  const p = usePathname();
  const item = [
    { href: "/super", label: "Sekolah", ikon: School, badge: 0, aktif: p === "/super" || p.startsWith("/super/sekolah") },
    { href: "/super/kode", label: "Buat kode", ikon: KeyRound, badge: 0, aktif: p.startsWith("/super/kode") },
    { href: "/super/masukan", label: "Masukan", ikon: MessageSquareText, badge: masukan, aktif: p.startsWith("/super/masukan") },
    { href: "/super/testimoni", label: "Testimoni", ikon: Star, badge: 0, aktif: p.startsWith("/super/testimoni") },
    { href: "/super/pengaturan", label: "Pengaturan", ikon: Settings, badge: 0, aktif: p.startsWith("/super/pengaturan") || p.startsWith("/super/galat") },
  ];
  return (
    <nav aria-label="Menu pemilik" className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:left-0 lg:right-auto lg:w-60 lg:border-r lg:border-t-0 lg:pb-0">
      <div className="hidden px-5 pb-4 pt-6 lg:block"><Logo /></div>
      <ul className="mx-auto grid max-w-2xl grid-cols-5 lg:mx-0 lg:max-w-none lg:grid-cols-1 lg:gap-1 lg:px-3">
        {item.map((i) => (
          <li key={i.href}>
            <Link href={i.href} aria-current={i.aktif ? "page" : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold active:bg-neutral-100 lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-2 lg:text-sm ${i.aktif ? "text-[var(--biru)] lg:bg-[var(--biru-muda)]" : "text-neutral-600"}`}>
              <span className={`relative grid h-7 w-12 place-items-center rounded-full ${i.aktif ? "bg-[var(--biru-muda)]" : ""}`}>
                <i.ikon className="size-5" aria-hidden />
                {i.badge > 0 && <span className="absolute -right-0.5 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] font-bold leading-5 text-white" aria-label={`${i.badge} belum dibaca`}>{i.badge}</span>}
              </span>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
