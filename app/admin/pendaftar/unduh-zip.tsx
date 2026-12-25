"use client";

import { useState } from "react";
import { FolderDown } from "lucide-react";
import { tampilkanToast } from "@/components/toast";
import { daftarBerkas, type IsiZip } from "./unduh-berkas-actions";

// Dipecah supaya memori HP tidak penuh saat pendaftarnya ratusan.
const MAKS_BAGIAN = 150 * 1024 * 1024;

function simpan(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nama;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function ambil(url: string): Promise<Uint8Array<ArrayBuffer> | null> {
  for (let i = 0; i < 2; i++) {
    try { const r = await fetch(url); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch {}
  }
  return null;
}

/** Unduh berkas pendaftar sebagai ZIP, satu folder per anak, ditambah data lengkap dalam Excel. ZIP disusun di perangkat admin. */
export default function UnduhZip({ kueri = "", ids, nama, label, className }: { kueri?: string; ids?: string[]; nama: string; label: string; className: string }) {
  const [proses, setProses] = useState("");

  async function unduh() {
    setProses("Menyiapkan…");
    try {
      const r = await daftarBerkas(ids ? { ids } : { kueri });
      if (!r.ok) return tampilkanToast(r.pesan, true);
      const isi: IsiZip[] = [{ nama: "Data pendaftar.xlsx", url: `/admin/pendaftar/unduh?${ids ? `ids=${ids.join(",")}` : kueri}` }, ...r.isi];
      const { Zip, ZipPassThrough } = await import("fflate");
      let potong: Uint8Array<ArrayBuffer>[] = [], ukuran = 0, bagian = 0, gagal = 0;
      const buat = () => new Zip((_e, d) => { potong.push(d as Uint8Array<ArrayBuffer>); });
      let zip = buat();
      const tutup = (akhir: boolean) => {
        zip.end();
        bagian++;
        simpan(new Blob(potong, { type: "application/zip" }), akhir && bagian === 1 ? `${nama}.zip` : `${nama}-bagian-${bagian}.zip`);
        potong = []; ukuran = 0; zip = buat();
      };
      for (let i = 0; i < isi.length; i += 5) {
        setProses(`${Math.min(i + 5, isi.length)} dari ${isi.length}`);
        const grup = isi.slice(i, i + 5);
        const data = await Promise.all(grup.map((x) => ambil(x.url)));
        data.forEach((d, n) => {
          if (!d) { gagal++; return; }
          // foto dan PDF sudah kecil, jadi disimpan apa adanya tanpa dikompres lagi
          const f = new ZipPassThrough(grup[n].nama);
          zip.add(f); f.push(d, true); ukuran += d.length;
        });
        if (ukuran > MAKS_BAGIAN && i + 5 < isi.length) tutup(false);
      }
      if (gagal === isi.length) return tampilkanToast("Berkas gagal diunduh. Periksa koneksi, lalu coba lagi.", true);
      tutup(true);
      tampilkanToast(gagal ? `${gagal} berkas gagal diunduh. Coba lagi.` : "ZIP tersimpan di folder Download", gagal > 0);
    } catch {
      tampilkanToast("Koneksi terputus. Coba lagi.", true);
    } finally { setProses(""); }
  }

  return (
    <button type="button" className={className} disabled={!!proses} onClick={() => void unduh()}>
      <FolderDown className="size-4 shrink-0" aria-hidden />{proses || label}
    </button>
  );
}
