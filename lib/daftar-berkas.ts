/** Pisahkan nama berkas per baris, koma, atau titik koma. Koma di dalam kurung dibiarkan. */
export const pisahBerkas = (teks: string) => [...new Set(teks.split(/[\n;]|,(?![^(\n]*\))/).map((x) => x.trim()).filter(Boolean))];
