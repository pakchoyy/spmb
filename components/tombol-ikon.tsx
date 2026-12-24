import type { LucideIcon } from "lucide-react";

/** Tombol kecil bergambar (44px), dengan label untuk pembaca layar. */
export function TombolIkon({ ikon: Ikon, label, bahaya, ...p }: { ikon: LucideIcon; label: string; bahaya?: boolean } & Omit<React.ComponentProps<"button">, "children">) {
  return (
    <button type="button" aria-label={label} title={label} {...p}
      className={`grid size-11 shrink-0 place-items-center rounded-xl transition active:scale-95 disabled:opacity-30 ${bahaya ? "bg-red-50 text-red-700" : "bg-[var(--biru-muda)] text-[var(--biru)]"}`}>
      <Ikon className="size-5" aria-hidden />
    </button>
  );
}
