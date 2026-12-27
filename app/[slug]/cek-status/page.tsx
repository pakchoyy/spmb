import { notFound } from "next/navigation";
import { ambilSekolah } from "@/lib/sekolah-publik";
import CekForm from "./cek-form";

export const metadata = { title: "Cek status", robots: { index: false } };

export const revalidate = 600; // hanya info sekolah; data pendaftar diambil lewat server action
export const generateStaticParams = () => [];

export default async function CekStatus({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await ambilSekolah(slug);
  if (!s) notFound();
  return <CekForm slug={slug} nama={s.nama} format={s.format_berkas} bisaUnggah={s.status === "trial" || s.status === "aktif"} wa={s.kontak_wa} />;
}
