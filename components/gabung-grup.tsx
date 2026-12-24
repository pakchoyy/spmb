import { IkonWa } from "@/components/ikon-merek";

/** Ajakan gabung grup WhatsApp sekolah, hanya untuk anak yang sudah Diterima. */
export const GabungGrup = ({ link }: { link: string }) => (
  <section className="space-y-3 rounded-3xl bg-[var(--mint-muda)] p-5 text-center print:hidden">
    <p className="font-bold">Langkah berikutnya: gabung grup WhatsApp</p>
    <p className="text-sm text-neutral-700">Info sekolah untuk siswa baru dibagikan di grup ini.</p>
    <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-wa w-full"><IkonWa className="size-5" aria-hidden />Gabung grup</a>
  </section>
);
