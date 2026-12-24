import { notFound } from "next/navigation";
import { Kembali } from "@/components/kembali";
import { wajibAdmin } from "@/lib/sekolah-saya";
import PendaftarForm, { type Pertanyaan } from "../../pendaftar-form";

export const dynamic = "force-dynamic";

export default async function Ubah({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await wajibAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: p }, { data: jalur }, { data: form }] = await Promise.all([
    db.from("pendaftar").select("id,nomor,nama_anak,tanggal_lahir,wa_ortu,jalur_id,isian").eq("id", id).maybeSingle(),
    db.from("jalur").select("id,nama").order("nama"),
    db.from("form_field").select("label,tipe,opsi").order("urutan").order("id"),
  ]);
  if (!p) notFound();
  const isian = (p.isian ?? {}) as Record<string, string>;
  const tanya = (form ?? []) as Pertanyaan[];
  // isian lama yang pertanyaannya sudah dihapus tetap bisa diubah
  const lama = Object.keys(isian).filter((k) => !tanya.some((t) => t.label === k)).map((label) => ({ label, tipe: "teks", opsi: null }));
  return (
    <main className="mx-auto w-full max-w-2xl lg:max-w-3xl lg:pt-8 space-y-4 px-4 pb-6 pt-4">
      <Kembali href={`/admin/pendaftar/${id}`}>Kembali ke data</Kembali>
      <h1 className="font-serif text-2xl font-bold">Ubah data · {p.nomor}</h1>
      <PendaftarForm awal={{ id, nama: p.nama_anak, tglLahir: p.tanggal_lahir, wa: p.wa_ortu ?? "", jalur: p.jalur_id ?? "", isian }} jalur={jalur ?? []} form={[...tanya, ...lama]} />
    </main>
  );
}
