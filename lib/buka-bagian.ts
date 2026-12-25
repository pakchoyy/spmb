/** Buka bagian pengaturan (akordeon) yang memuat elemen ber-id ini, lalu gulir ke sana. false bila tidak ada. */
export function bukaBagian(id: string): boolean {
  // di mode langsung diterima, jalur dan biodata diatur di dalam "Cara penerimaan"
  const ganti: Record<string, string> = { jalur: "mode-kuota", form: "mode-biodata" };
  const el = document.getElementById(id) ?? document.getElementById(ganti[id] ?? "");
  if (!el) return false;
  const bagian = el.closest("details");
  if (bagian) bagian.open = true;
  el.scrollIntoView({ block: "start" });
  return true;
}

/** Seperti bukaBagian, tetapi menunggu bagiannya muncul dulu (setelah pengaturan disimpan dan halaman diperbarui). */
export function bukaNanti(id: string, sisa = 20) {
  if (!document.getElementById(id) && sisa > 0) setTimeout(() => bukaNanti(id, sisa - 1), 150);
  else bukaBagian(id);
}
