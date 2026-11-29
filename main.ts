// GRAND BAZAAR BRAWL — pintu masuk penyerahan entri.
//
// File ini yang dijalankan penilai dengan Node 22, tanpa build step dan
// hanya memakai pustaka standar. Kerjanya tiga langkah: (1) menyalin folder
// game/ dan screenshots/ dari sebelah file ini ke folder keluaran, (2)
// meminta pustaka vendor (vendor/makefun-game.ts) merangkum isi folder itu
// menjadi dossier.json, dan (3) kalau rangkuman itu ditolak karena ada batas
// yang terlampaui, mencetak semua alasan penolakannya lalu keluar dengan
// kode 1, supaya masalahnya ketahuan saat latihan lokal, bukan saat dinilai.
//
// Di luar wadah penilai, folder keluaran bisa diganti lewat variabel
// lingkungan MAKEFUN_OUTPUT_DIR:
//   contoh: MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Ditulis dari nol untuk entri ini; bukan salinan main.ts bawaan kit.

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath as ubahUrlJadiPath } from "node:url";
import * as pustaka from "./vendor/makefun-game.ts";

// Folder tempat file ini berada, dan folder tempat hasil diserahkan.
const folderAsal = ubahUrlJadiPath(new URL(".", import.meta.url));
const folderTujuan = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Batas-batas yang dipakai penilai (kit menyebutnya reference/gate.json):
// angka di sini harus sama persis dengan batas penilai, kalau tidak dossier
// yang dihasilkan bisa berbeda atau entri ditolak.
const KIB = 1024;
const MIB = KIB * KIB;
const batasDossier: pustaka.DossierCaps = {
  text_max_bytes: 160 * KIB,
  screenshots: { max: 4, max_bytes: 256 * KIB },
  game_max_files: 993, // jumlah entri terbanyak di game/
  game_max_bytes: 48 * MIB,
  game_path_max_bytes: 1000, // panjang jalur terjauh di game/, dalam byte
};

// Menyalin satu folder secara utuh ke folder keluaran. Folder wajib yang
// tidak ada membuat penyerahan gagal; folder opsional yang tidak ada
// dilewati begitu saja.
function salinFolder(nama: string, wajib: boolean): void {
  const asal = path.join(folderAsal, nama);
  const tujuan = path.join(folderTujuan, nama);
  if (!fs.existsSync(asal)) {
    if (wajib) throw new Error(`folder ${nama}/ tidak ditemukan di ${folderAsal}`);
    return;
  }
  fs.cpSync(asal, tujuan, { recursive: true });
}

// Alur penyerahan: siapkan folder keluaran, salin paket game, lalu susun
// dossier.json. Kalau pustaka vendor menolak, cetak semua alasannya dan
// keluar dengan kode 1.
function serahkan(): void {
  fs.mkdirSync(folderTujuan, { recursive: true });
  salinFolder("game", true);
  fs.mkdirSync(path.join(folderTujuan, "screenshots"), { recursive: true });
  salinFolder("screenshots", false);
  try {
    const isiDossier = pustaka.buildDossier(folderTujuan, batasDossier);
    fs.writeFileSync(path.join(folderTujuan, "dossier.json"), isiDossier);
  } catch (gagal) {
    if (!(gagal instanceof pustaka.DossierError)) throw gagal;
    console.error(laporanPenolakan(gagal));
    process.exitCode = 1; // kode 1 supaya kegagalan ketahuan di latihan lokal
  }
}

// ---- Laporan penolakan: pemeriksaan ulang mandiri atas folder hasil ----
//
// buildDossier berhenti di penolakan pertama yang ditemuinya. Supaya semua
// masalah tercetak sekaligus, fungsi-fungsi di bawah ini memeriksa ulang
// folder hasil dengan aturannya sendiri: folder game/ (jumlah entri, total
// byte, panjang jalur, keberadaan index.html) dan folder screenshots/
// (jumlah, ukuran, dan format gambar). Pesan-pesannya ditulis sendiri,
// bukan salinan kit.

// Angka dengan pemisah ribuan gaya Indonesia, untuk pesan yang mudah dibaca.
function ribuan(angka: number): string {
  return String(angka).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Benar kalau lokasi adalah folder yang ada.
function adaFolder(lokasi: string): boolean {
  try {
    return fs.lstatSync(lokasi).isDirectory();
  } catch {
    return false;
  }
}

// Isi satu folder; kalau tidak bisa dibaca, catat masalahnya dan kembalikan
// daftar kosong.
function isiFolder(lokasi: string, label: string, masalah: string[]): fs.Dirent[] {
  try {
    return fs.readdirSync(lokasi, { withFileTypes: true });
  } catch {
    masalah.push(`dossier: ${label} tidak bisa dibaca`);
    return [];
  }
}

// Memeriksa folder game/ di hasil penyerahan dan menambahkan setiap
// pelanggaran batas ke daftar masalah.
function periksaGame(masalah: string[]): void {
  const akarGame = path.join(folderTujuan, "game");
  if (!adaFolder(akarGame)) {
    masalah.push("dossier: game/ tidak ada atau bukan folder (game/ berisi file statis, index.html di akarnya)");
    return;
  }
  const berkas: { rel: string; byte: number }[] = [];
  const hitungPerAkar = new Map<string, number>();
  const jalanPanjang: string[] = [];
  let entri = 0;

  const susuri = (relatif: string): void => {
    const lokasi = relatif === "" ? akarGame : path.join(akarGame, relatif);
    const label = relatif === "" ? "game/" : `game/${relatif}/`;
    for (const entriDir of isiFolder(lokasi, label, masalah)) {
      const rel = relatif === "" ? entriDir.name : `${relatif}/${entriDir.name}`;
      const panjangJalur = Buffer.byteLength(rel);
      if (panjangJalur > (batasDossier.game_path_max_bytes ?? Infinity)) {
        jalanPanjang.push(`dossier cap: game/${rel} jalurnya ${ribuan(panjangJalur)} byte (maks ${ribuan(batasDossier.game_path_max_bytes!)})`);
      }
      entri += 1;
      const penuh = path.join(akarGame, rel);
      const info = fs.lstatSync(penuh);
      if (info.isDirectory()) {
        susuri(rel);
      } else if (info.isFile()) {
        berkas.push({ rel, byte: info.size });
      } else {
        masalah.push(`dossier: game/${rel} adalah tautan simbolik atau file khusus (game/ hanya berisi file dan folder biasa)`);
      }
      if (relatif !== "") {
        const puncak = rel.split("/")[0] ?? rel;
        hitungPerAkar.set(puncak, (hitungPerAkar.get(puncak) ?? 0) + 1);
      }
    }
  };
  susuri("");

  for (const jalan of jalanPanjang.slice(0, 5)) masalah.push(jalan);
  if (jalanPanjang.length > 5) {
    masalah.push(`dossier cap: ... dan ${ribuan(jalanPanjang.length - 5)} jalur lain di bawah game/ yang melebihi ${ribuan(batasDossier.game_path_max_bytes!)} byte`);
  }
  const maksEntri = batasDossier.game_max_files ?? Infinity;
  if (entri > maksEntri) {
    const terbanyak = [...hitungPerAkar.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([puncak, jumlah]) => `game/${puncak}/ (${ribuan(jumlah)})`);
    masalah.push(`dossier cap: game/ berisi ${ribuan(entri)} file dan folder (maks ${ribuan(maksEntri)})${terbanyak.length > 0 ? `; terbanyak di ${terbanyak.join(", ")}` : ""}`);
  }
  const totalByte = berkas.reduce((jumlah, satu) => jumlah + satu.byte, 0);
  const maksByte = batasDossier.game_max_bytes ?? Infinity;
  if (totalByte > maksByte) {
    const terbesar = [...berkas]
      .sort((a, b) => b.byte - a.byte)
      .slice(0, 3)
      .map((satu) => `game/${satu.rel} (${ribuan(satu.byte)} byte)`);
    masalah.push(`dossier cap: file-file game/ berjumlah ${ribuan(totalByte)} byte (maks ${ribuan(maksByte)}); terbesar: ${terbesar.join(", ")}`);
  }
  const lokasiIndeks = path.join(akarGame, "index.html");
  let indeksAdalahFolder = false;
  try {
    indeksAdalahFolder = fs.lstatSync(lokasiIndeks).isDirectory();
  } catch {
    // index.html tidak ada: ditangani di bawah.
  }
  const indeks = berkas.find((satu) => satu.rel === "index.html");
  if (indeksAdalahFolder) {
    masalah.push("dossier: game/index.html adalah folder, bukan halaman");
  } else if (indeks === undefined) {
    masalah.push("dossier: game/index.html tidak ada (halaman yang dibuka browser, di akar game/)");
  } else if (indeks.byte > pustaka.INDEX_HTML_MAX_BYTES) {
    masalah.push(`dossier cap: game/index.html ${ribuan(indeks.byte)} byte (maks ${ribuan(pustaka.INDEX_HTML_MAX_BYTES)})`);
  }
}

// Memeriksa folder screenshots/ di hasil penyerahan dan menambahkan setiap
// pelanggaran batas ke daftar masalah.
function periksaGambar(masalah: string[]): void {
  const folderGambar = path.join(folderTujuan, "screenshots");
  const maksGambar = Math.min(batasDossier.screenshots?.max ?? pustaka.DOSSIER_MAX_IMAGES, pustaka.DOSSIER_MAX_IMAGES);
  const maksByteGambar = Math.min(batasDossier.screenshots?.max_bytes ?? pustaka.DOSSIER_MAX_BYTES, pustaka.DOSSIER_MAX_BYTES);
  if (!adaFolder(folderGambar)) {
    masalah.push("dossier: screenshots/ tidak ada atau bukan folder (tempat tangkapan layar PNG atau JPEG, yang pertama menurut nama jadi sampul)");
    return;
  }
  const nama = isiFolder(folderGambar, "screenshots/", masalah)
    .filter((entriDir) => entriDir.isFile() && !entriDir.name.startsWith("."))
    .map((entriDir) => entriDir.name)
    .sort();
  if (nama.length === 0) {
    masalah.push("dossier: screenshots/ tidak berisi gambar (yang pertama menurut nama jadi sampul)");
  }
  if (nama.length > maksGambar) {
    masalah.push(`dossier cap: screenshots/ berisi ${ribuan(nama.length)} file (maks ${ribuan(maksGambar)}): ${nama.join(", ")}`);
  }
  for (const satu of nama) {
    const lokasi = path.join(folderGambar, satu);
    if (!/^[^.\-][\w.\-]{0,127}$/.test(satu)) {
      masalah.push(`dossier: screenshots/${satu}: nama hanya huruf, angka, dan . _ -, 1 sampai 128 karakter, tidak diawali . atau -`);
    }
    const byte = fs.lstatSync(lokasi).size;
    if (byte > maksByteGambar) {
      masalah.push(`dossier cap: screenshots/${satu} ${ribuan(byte)} byte (maks ${ribuan(maksByteGambar)})`);
    }
    const kepala = Buffer.alloc(8);
    const penanda = fs.openSync(lokasi, "r");
    try {
      fs.readSync(penanda, kepala, 0, 8, 0);
    } finally {
      fs.closeSync(penanda);
    }
    const adalahPng = kepala[0] === 0x89 && kepala[1] === 0x50 && kepala[2] === 0x4e && kepala[3] === 0x47 && kepala[4] === 0x0d && kepala[5] === 0x0a && kepala[6] === 0x1a && kepala[7] === 0x0a;
    const adalahJpeg = kepala[0] === 0xff && kepala[1] === 0xd8 && kepala[2] === 0xff;
    if (!adalahPng && !adalahJpeg) {
      masalah.push(`dossier: screenshots/${satu} bukan PNG maupun JPEG (screenshots/ hanya berisi gambar; simpan file lain seperti shots.json di sebelahnya)`);
    }
  }
}

// Merangkai laporan penolakan: semua masalah yang ditemukan, lalu pesan asli
// buildDossier. Kalau tidak ada masalah yang ditemukan, kembalikan pesan
// asli itu saja.
function laporanPenolakan(gagal: Error): string {
  const masalah: string[] = [];
  try {
    periksaGame(masalah);
    periksaGambar(masalah);
  } catch {
    // Ada file yang berubah saat diperiksa: pesan asli buildDossier di bawah
    // tetap menyebut penolakannya.
  }
  if (masalah.length === 0) return `main.ts: dossier.json tidak ditulis: ${gagal.message}`;
  const kepala = `main.ts: dossier.json tidak ditulis: buildDossier menolak entri ini (${masalah.length === 1 ? "1 alasan" : `${masalah.length} alasan`}):`;
  const rincian = masalah.map((baris) => `  ${baris}`);
  const penutup = `(buildDossier berhenti di yang pertama ditemuinya: ${gagal.message})`;
  return [kepala, ...rincian, penutup].join("\n");
}

serahkan();
