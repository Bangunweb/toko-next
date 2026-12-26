// INTI — jangan diedit. Chat AI dari browser memakai kunci API khusus "Chat website": kunci lama bernama sama
// dicabut, kunci baru dibuat dan disimpan di localStorage per pelanggan. Lalu kirim + stream + batal.
import type { ChatMessage, Toko } from '@bangunweb/toko';

const kunciSimpan = (toko: Toko, id: number) => `toko-chat:${toko.apiUrl}:${id}`;

function baca(k: string): { id: number; secret: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(k) || 'null');
    return v && typeof v.secret === 'string' && typeof v.id === 'number' ? v : null;
  } catch {
    return null;
  }
}

/** Pastikan ada kunci chat yang masih hidup → kunci rahasia. */
export async function siapkanKunciChat(toko: Toko, pelangganId: number, namaKunci: string): Promise<string> {
  const k = kunciSimpan(toko, pelangganId);
  const daftar = await toko.keys.list();
  const tersimpan = baca(k);
  if (tersimpan && daftar.some((x) => x.id === tersimpan.id)) return tersimpan.secret;
  for (const x of daftar) {
    if (x.name === namaKunci) await toko.keys.revoke(x.id).catch(() => undefined);
  }
  const baru = await toko.keys.create({ name: namaKunci });
  localStorage.setItem(k, JSON.stringify({ id: baru.id, secret: baru.secret }));
  return baru.secret;
}

export function lupakanKunciChat(toko: Toko, pelangganId: number): void {
  localStorage.removeItem(kunciSimpan(toko, pelangganId));
}

/**
 * Cabut kunci chat di server. Dipanggil SEBELUM keluar (masih perlu sesi).
 * - Biasa: hanya kunci yang tersimpan di perangkat ini.
 * - semua=true ("Keluar dari semua perangkat"): juga semua kunci bernama namaKunci, karena kunci chat di perangkat
 *   lain tersimpan di localStorage perangkat itu dan tidak ikut mati bersama sesi.
 * Galat diabaikan; ditunggu paling lama 4 detik agar tombol Keluar tidak macet saat jaringan buruk.
 */
export async function cabutKunciChat(toko: Toko, pelangganId: number, semua = false, namaKunci = ''): Promise<void> {
  const tersimpan = baca(kunciSimpan(toko, pelangganId));
  if (!tersimpan && !semua) return;
  const kerja = async () => {
    const id = new Set<number>(tersimpan ? [tersimpan.id] : []);
    if (semua && namaKunci) {
      try {
        for (const x of await toko.keys.list()) if (x.name === namaKunci) id.add(x.id);
      } catch {
        /* daftar gagal: tetap cabut kunci yang diketahui */
      }
    }
    await Promise.all([...id].map((k) => toko.keys.revoke(k).catch(() => undefined)));
  };
  await Promise.race([kerja(), new Promise((selesai) => setTimeout(selesai, 4000))]);
}

/**
 * Hapus kunci, riwayat, pilihan model chat, dan hasil media semua pelanggan toko ini dari perangkat. Dipanggil saat keluar
 * dan setiap kali tidak ada sesi (keluar di tab lain, sesi kedaluwarsa), supaya rahasia tidak tertinggal di
 * komputer bersama.
 */
export function hapusJejakChat(toko: Toko): void {
  try {
    // v1.6: termasuk jejak halaman Lagu, video & suara (pilihan model, antrean video, penanda hasil di IndexedDB).
    const awalan = [
      'toko-chat:',
      'toko-chat-log:',
      'toko-chat-model:',
      'toko-media-model:',
      'toko-media-video:',
      'toko-media-ada:',
    ].map((a) => `${a}${toko.apiUrl}:`);
    let adaMedia = false;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && awalan.some((a) => k.startsWith(a))) {
        if (k.startsWith('toko-media-ada:')) adaMedia = true;
        localStorage.removeItem(k);
      }
    }
    // Hasil lagu/suara/video tersimpan di IndexedDB "toko-media": hapus juga (komputer bersama).
    if (adaMedia) globalThis.indexedDB?.deleteDatabase('toko-media');
  } catch {
    /* storage diblokir: tidak ada yang tersimpan */
  }
}

/** Kirim percakapan; onPotongan(teksSejauhIni) tiap potongan datang. Mengembalikan teks lengkap. */
export async function kirimChat(
  toko: Toko,
  i: { apiKey: string; model: string; messages: ChatMessage[]; signal?: AbortSignal; onPotongan?: (s: string) => void },
): Promise<string> {
  let teks = '';
  for await (const potongan of toko.ai.chatStream({
    apiKey: i.apiKey,
    model: i.model,
    messages: i.messages,
    signal: i.signal,
  })) {
    teks += potongan;
    i.onPotongan?.(teks);
  }
  return teks;
}

/** Riwayat chat per pelanggan di localStorage. */
export function bacaLog(toko: Toko, id: number): ChatMessage[] {
  try {
    const v = JSON.parse(localStorage.getItem(`toko-chat-log:${toko.apiUrl}:${id}`) || '[]');
    return Array.isArray(v)
      ? v.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      : [];
  } catch {
    return [];
  }
}

export function simpanLog(toko: Toko, id: number, log: ChatMessage[]): void {
  localStorage.setItem(`toko-chat-log:${toko.apiUrl}:${id}`, JSON.stringify(log.slice(-60)));
}
