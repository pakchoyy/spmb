/**
 * Isian data murid mengikuti Formulir Peserta Didik (F-PD) Dapodik.
 * Label disimpan sebagai kunci jawaban pendaftar, jadi jangan diganti namanya.
 */
type Isian = { tipe: "teks" | "paragraf" | "pilihan"; opsi?: string[]; wajib: boolean };

const teks = (wajib = true): Isian => ({ tipe: "teks", wajib });
const pilih = (wajib: boolean, ...opsi: string[]): Isian => ({ tipe: "pilihan", opsi, wajib });

const pendidikan = pilih(false, "Tidak sekolah", "Putus SD", "SD sederajat", "SMP sederajat", "SMA sederajat", "D1", "D2", "D3", "D4/S1", "S2", "S3");
const pekerjaan = pilih(false, "Tidak bekerja", "Nelayan", "Petani", "Peternak", "PNS/TNI/Polri", "Karyawan swasta", "Pedagang kecil", "Pedagang besar", "Wiraswasta", "Wirausaha", "Buruh", "Pensiunan", "Lainnya", "Meninggal dunia");
const penghasilan = pilih(false, "Kurang dari Rp500.000", "Rp500.000 - Rp999.999", "Rp1.000.000 - Rp1.999.999", "Rp2.000.000 - Rp4.999.999", "Rp5.000.000 - Rp20.000.000", "Lebih dari Rp20.000.000", "Tidak berpenghasilan");

export const PAKET_MURID: Record<string, Isian> = {
  "Jenis kelamin": pilih(true, "Laki-laki", "Perempuan"),
  "Tempat lahir": teks(),
  "NIK anak": teks(),
  "No. KK": teks(),
  NISN: teks(false),
  "No. registrasi akta lahir": teks(false),
  Agama: pilih(true, "Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu", "Lainnya"),
  "Anak ke berapa": teks(false),
  "Asal sekolah/TK": teks(false),
  "Alamat lengkap": { tipe: "paragraf", wajib: true },
  RT: teks(),
  RW: teks(),
  Dusun: teks(false),
  "Desa/Kelurahan": teks(),
  Kecamatan: teks(),
  "Kode pos": teks(false),
  "Tinggal bersama": pilih(false, "Orang tua", "Wali", "Kos", "Asrama", "Panti asuhan", "Lainnya"),
  "Transportasi ke sekolah": pilih(false, "Jalan kaki", "Kendaraan pribadi", "Kendaraan umum", "Jemputan sekolah", "Kereta api", "Ojek", "Andong/becak", "Perahu", "Lainnya"),
  "Nama bapak": teks(),
  "NIK bapak": teks(false),
  "Tahun lahir bapak": teks(false),
  "Pendidikan bapak": pendidikan,
  "Pekerjaan bapak": pekerjaan,
  "Penghasilan bapak": penghasilan,
  "Nama ibu": teks(),
  "NIK ibu": teks(false),
  "Tahun lahir ibu": teks(false),
  "Pendidikan ibu": pendidikan,
  "Pekerjaan ibu": pekerjaan,
  "Penghasilan ibu": penghasilan,
  "Nama wali": teks(false),
};

/** Isian paket yang belum ada di formulir ("Nama ayah" dari formulir lama dianggap sama dengan "Nama bapak"). */
export function paketKurang(label: string[]): string[] {
  const ada = new Set(label.map((l) => l.trim().toLowerCase()));
  if (ada.has("nama ayah")) ada.add("nama bapak");
  return Object.keys(PAKET_MURID).filter((l) => !ada.has(l.toLowerCase()));
}

const DIGIT: Record<string, number> = { "NIK anak": 16, "No. KK": 16, "NIK bapak": 16, "NIK ibu": 16, NISN: 10 };
export const isianAngka = (label: string) => label in DIGIT;

/** Buang spasi, titik, dan strip dari nomor identitas; isian lain tidak diubah. */
export const rapikan = (label: string, v: string) => (isianAngka(label) ? v.replace(/[\s.-]/g, "") : v.trim());

/** Pesan galat bila jumlah angka NIK, No. KK, atau NISN salah. Kosong dianggap benar. */
export function galatIsian(label: string, v: string): string {
  const n = DIGIT[label], isi = rapikan(label, v);
  if (!n || !isi || new RegExp(`^\\d{${n}}$`).test(isi)) return "";
  return `${label} harus ${n} angka${/^\d+$/.test(isi) ? `, sekarang ${isi.length}` : ""}.`;
}

/**
 * Digit 7-12 NIK berisi tanggal lahir (DDMMYY; perempuan: tanggal + 40).
 * Hanya peringatan: ada NIK resmi yang memang berbeda dari akta.
 */
export function peringatanNik(nik: string, tglLahir: string): string {
  const isi = rapikan("NIK anak", nik);
  if (!/^\d{16}$/.test(isi) || !/^\d{4}-\d{2}-\d{2}$/.test(tglLahir)) return "";
  const [th, bl, tg] = tglLahir.split("-");
  const hari = String(Number(isi.slice(6, 8)) % 40).padStart(2, "0");
  return hari + isi.slice(8, 12) === tg + bl + th.slice(2) ? "" : "NIK tidak cocok dengan tanggal lahir. Cek lagi di KK, jangan tertukar dengan nomor KK.";
}

type Murid = { nomor: string; nama: string; tglLahir: string; wa: string | null; isian: Record<string, string> };

/** Baris judul dan isi lembar "Data Dapodik", urut seperti formulir F-PD. Semua sel berupa teks. */
export function lembarDapodik(murid: Murid[]): string[][] {
  type Kolom = [judul: string, isi: (m: Murid) => string | undefined];
  const dari = (...label: string[]): Kolom[] => label.map((l) => [l, (m) => m.isian[l]]);
  const ortu = ["NIK", "Tahun lahir", "Pendidikan", "Pekerjaan", "Penghasilan"];
  const kolom: Kolom[] = [
    ["Nama lengkap", (m) => m.nama],
    ...dari("Jenis kelamin", "NISN", "NIK anak", "No. KK", "Tempat lahir"),
    ["Tanggal lahir", (m) => m.tglLahir.split("-").reverse().join("/")],
    ...dari("No. registrasi akta lahir", "Agama", "Alamat lengkap", "RT", "RW", "Dusun", "Desa/Kelurahan", "Kecamatan", "Kode pos",
      "Tinggal bersama", "Transportasi ke sekolah", "Anak ke berapa"),
    ["Nama bapak", (m) => m.isian["Nama bapak"] ?? m.isian["Nama ayah"]],
    ...dari(...ortu.map((l) => `${l} bapak`), "Nama ibu", ...ortu.map((l) => `${l} ibu`)),
    ...dari("Nama wali"),
    ["Nomor HP", (m) => m.wa?.replace(/^62/, "0")],
    ...dari("Asal sekolah/TK"),
    ["No. Pendaftaran", (m) => m.nomor],
    ["Perlu dicek", (m) => [
      ...Object.keys(DIGIT).map((l) => galatIsian(l, m.isian[l] ?? "")),
      peringatanNik(m.isian["NIK anak"] ?? "", m.tglLahir),
    ].filter(Boolean).join(" ")],
  ];
  return [kolom.map(([judul]) => judul), ...murid.map((m) => kolom.map(([, isi]) => isi(m) ?? ""))];
}
