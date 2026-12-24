import { keJpeg, MAKS_BYTE } from "@/lib/berkas";

const MAKS_HALAMAN = 30;
type Halaman = { jpg: Uint8Array<ArrayBuffer>; w: number; h: number; lebar: number; tinggi: number };

/** Susun PDF sederhana: satu gambar JPEG per halaman, ukuran kertas mengikuti aslinya. */
function susunPdf(hal: Halaman[]): Blob {
  const enc = new TextEncoder(), isi: Uint8Array<ArrayBuffer>[] = [], posisi: number[] = [];
  let n = 0;
  const tulis = (x: string | Uint8Array<ArrayBuffer>) => { const b = typeof x === "string" ? enc.encode(x) : x; isi.push(b); n += b.length; };
  const objek = (no: number, ...bagian: (string | Uint8Array<ArrayBuffer>)[]) => { posisi[no] = n; tulis(`${no} 0 obj\n`); bagian.forEach(tulis); tulis("\nendobj\n"); };
  tulis("%PDF-1.4\n");
  objek(1, "<</Type/Catalog/Pages 2 0 R>>");
  objek(2, `<</Type/Pages/Count ${hal.length}/Kids[${hal.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  hal.forEach((p, i) => {
    const o = 3 + i * 3, w = p.lebar.toFixed(2), h = p.tinggi.toFixed(2), gambar = `q ${w} 0 0 ${h} 0 0 cm /G Do Q`;
    objek(o, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Contents ${o + 1} 0 R/Resources<</XObject<</G ${o + 2} 0 R>>>>>>`);
    objek(o + 1, `<</Length ${gambar.length}>>stream\n${gambar}\nendstream`);
    objek(o + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>stream\n`, p.jpg, "\nendstream");
  });
  const xref = n, jumlah = 3 + hal.length * 3;
  tulis(`xref\n0 ${jumlah}\n0000000000 65535 f \n${posisi.slice(1).map((x) => `${String(x).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${jumlah}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(isi, { type: "application/pdf" });
}

/** Kecilkan PDF di browser: tiap halaman digambar ulang sebagai JPEG. Dimuat hanya saat ada PDF besar. */
export async function kompresPdf(file: File): Promise<File> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const tugas = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const dok = await tugas.promise;
    if (dok.numPages > MAKS_HALAMAN) throw new Error("Halaman PDF terlalu banyak. Foto halaman yang diperlukan saja.");
    const jatah = Math.min(350 * 1024, Math.floor((MAKS_BYTE * 0.95) / dok.numPages));
    const hal: Halaman[] = [];
    for (let i = 1; i <= dok.numPages; i++) {
      const page = await dok.getPage(i), asli = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 1600 / Math.max(asli.width, asli.height) });
      const c = document.createElement("canvas");
      c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
      await page.render({ canvasContext: c.getContext("2d")!, viewport }).promise;
      const k = await keJpeg(c, jatah);
      hal.push({ jpg: new Uint8Array(await k.blob.arrayBuffer()), w: k.w, h: k.h, lebar: asli.width, tinggi: asli.height });
      page.cleanup();
    }
    return new File([susunPdf(hal)], file.name, { type: "application/pdf" });
  } finally { void tugas.destroy(); }
}
