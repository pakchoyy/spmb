/** Buka bagian pengaturan (akordeon) yang memuat elemen ber-id ini, lalu gulir ke sana. false bila tidak ada. */
export function bukaBagian(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  const bagian = el.closest("details");
  if (bagian) bagian.open = true;
  el.scrollIntoView({ block: "start" });
  return true;
}
