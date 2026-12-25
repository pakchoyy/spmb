"use client";

/** Pilihan filter yang langsung diterapkan begitu diganti. */
export default function PilihKirim(p: React.ComponentProps<"select">) {
  return <select {...p} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="h-12 min-w-0 rounded-xl border border-neutral-300 bg-white px-3" />;
}
