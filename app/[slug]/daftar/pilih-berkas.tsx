"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, CheckCircle2, FileText, FolderOpen } from "lucide-react";
import { MIME } from "@/lib/berkas";
import { siapkanBerkas } from "./kirim-berkas";

function Pratinjau({ file, jenis }: { file: File; jenis: string }) {
  const url = useMemo(() => (file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt={`Pratinjau ${jenis}`} className="mt-2 h-28 w-full rounded-xl object-cover" />
    : <p className="mt-2 flex items-center gap-2 truncate rounded-xl bg-neutral-50 p-3 text-sm"><FileText className="size-4 shrink-0" aria-hidden />{file.name}</p>;
}

/** Langkah "Berkas" di formulir: dipilih dulu di HP, dikirim bersama data. */
export default function PilihBerkas({ syarat, format, berkas, ubah }: {
  syarat: string[]; format: string[]; berkas: Record<string, File>; ubah: (jenis: string, f: File) => void;
}) {
  const [sibuk, setSibuk] = useState("");
  const [galat, setGalat] = useState<Record<string, string>>({});
  const terima = format.map((f) => MIME[f]).filter(Boolean).join(",");

  async function pilih(j: string, f: File | undefined) {
    if (!f) return;
    setSibuk(j); setGalat((g) => ({ ...g, [j]: "" }));
    try { ubah(j, await siapkanBerkas(f, format)); }
    catch (e) { setGalat((g) => ({ ...g, [j]: e instanceof Error ? e.message : "Berkas tidak bisa dibaca. Coba foto ulang." })); }
    finally { setSibuk(""); }
  }

  return (
    <div className="space-y-3">
      {syarat.map((j) => {
        const f = berkas[j];
        const kelas = `btn btn-pil h-11 cursor-pointer ${sibuk ? "pointer-events-none opacity-50" : ""}`;
        return (
          <div key={j} className={`rounded-2xl border-2 p-3 ${f ? "border-[var(--mint)]" : "border-neutral-200"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{j}</span>
              {f ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--mint-muda)] px-2.5 py-0.5 text-xs font-bold text-[#0b6b52]"><CheckCircle2 className="size-3.5" aria-hidden />Siap</span>
                : <span className="shrink-0 rounded-full bg-[var(--kuning-muda)] px-2.5 py-0.5 text-xs font-bold text-[#8a5a00]">{sibuk === j ? "Memproses…" : "Wajib"}</span>}
            </div>
            {f && <Pratinjau file={f} jenis={j} />}
            <div className={`mt-2 grid gap-2 ${format.includes("jpg") ? "grid-cols-2" : ""}`}>
              {format.includes("jpg") && <label className={`${kelas} text-white`} style={{ background: "var(--aksen)" }}>
                <Camera className="size-4" aria-hidden />{f ? "Foto ulang" : "Ambil foto"}
                <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={!!sibuk} aria-label={`Ambil foto ${j}`}
                  onChange={(e) => { void pilih(j, e.target.files?.[0]); e.target.value = ""; }} />
              </label>}
              <label className={`${kelas} border-2 border-neutral-300 bg-white`}>
                <FolderOpen className="size-4" aria-hidden />{f ? "Ganti file" : "Pilih file"}
                <input type="file" accept={terima} className="sr-only" disabled={!!sibuk} aria-label={`Pilih file ${j}`}
                  onChange={(e) => { void pilih(j, e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
            {galat[j] && <p role="alert" className="mt-1 text-sm text-red-700">{galat[j]}</p>}
          </div>
        );
      })}
      <p className="text-sm text-neutral-600">Foto boleh ukuran berapa pun, otomatis dikecilkan.{format.includes("pdf") && " PDF maksimal 2 MB."}</p>
    </div>
  );
}
