'use client';
// Lagu, video & suara (v1.6): buat musik, suara (TTS), dan video AI langsung dari browser lewat gerbang AI toko
// (`toko.ai.gateway`) dengan kunci "Chat website" pelanggan. Harga = `price` dari API, tidak dihitung ulang di sini
// selain perkiraan tampilan. Hasil disimpan di perangkat ini (IndexedDB 'toko-media', 7 hari; bentuk data sama
// dengan starter HTML); video yang belum selesai dilanjutkan saat halaman dibuka lagi. MILIK ANDA.
import type { Balance, Customer, Toko } from '@bangunweb/toko';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { lupakanKunciChat, siapkanKunciChat } from '@/inti/chat';
import { angka, rupiah } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { useMuat } from '@/inti/hooks';
import { type ModelEtalase, media as modelMedia } from '@/inti/katalog';
import { Konfigurasi } from '@/inti/konfigurasi';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { LogoModel } from '../../Etalase';
import { Ikon, type NamaIkon } from '../../ikon';
import { useSaldoDasbor } from '../../KerangkaDasbor';
import { JudulDasbor, KotakGalat, Memuat } from '../../Komponen';

type JenisMedia = 'music' | 'speech' | 'video';
type ModelMedia = ModelEtalase & { price: number };

// [category API, ikon, kunci teks]
const JENIS: [JenisMedia, NamaIkon, string][] = [
  ['music', 'musik', 'musik'],
  ['speech', 'suara', 'suara'],
  ['video', 'video', 'video'],
];
const UMUR = 7 * 86400000;
const MAKS_HASIL = 30;

interface IsianHasil {
  prompt?: string;
  lyrics?: string;
  instrumental?: boolean;
  input?: string;
}

/** Bentuk objek di IndexedDB 'toko-media' / 'hasil' — SAMA dengan starter HTML. */
interface HasilMedia {
  id: string;
  pemilik: string;
  t: number;
  jenis: JenisMedia;
  model: string;
  nama: string;
  judul: string;
  ket: string;
  biaya: string;
  berkas: string;
  isian?: IsianHasil;
  blob: Blob;
}

/** Antrean video di localStorage `toko-media-video:${apiUrl}:${id}` — SAMA dengan starter HTML. */
interface TugasVideo {
  id: string;
  model: string;
  nama: string;
  judul: string;
  ket: string;
  isian: IsianHasil;
  rp?: number;
  harga?: number;
  t: number;
}

type Butir = { kunci: string; a: HasilMedia } | { kunci: string; judul: string; status: string; galat?: string };

interface Pengendali {
  status: (s: string) => void;
  galat: (pesan: string) => void;
  jadi: (...a: HasilMedia[]) => void;
}

/* ---------- simpanan di perangkat ---------- */
let janjiDb: Promise<IDBDatabase> | null = null;
function bukaDb(): Promise<IDBDatabase> {
  janjiDb ??= new Promise((ok, no) => {
    const r = indexedDB.open('toko-media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('hasil', { keyPath: 'id' });
    r.onsuccess = () => {
      const d = r.result;
      // Dihapus saat keluar (hapusJejakChat): lepas koneksi supaya penghapusan tidak tertahan.
      d.onversionchange = () => {
        d.close();
        janjiDb = null;
      };
      ok(d);
    };
    r.onerror = () => {
      janjiDb = null;
      no(r.error);
    };
  });
  return janjiDb;
}
async function kerjaDb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await bukaDb();
  return new Promise((ok, no) => {
    const tx = d.transaction('hasil', mode);
    const r = fn(tx.objectStore('hasil'));
    tx.oncomplete = () => ok(r.result);
    tx.onerror = () => no(tx.error);
  });
}
const db = {
  semua: async (pemilik: string): Promise<HasilMedia[]> => {
    try {
      const x = ((await kerjaDb('readonly', (s) => s.getAll())) || []) as HasilMedia[];
      return x.filter((a) => a.pemilik === pemilik);
    } catch {
      return [];
    }
  },
  simpan: (a: HasilMedia) => kerjaDb('readwrite', (s) => s.put(a)).catch(() => undefined),
  hapus: (id: string) => kerjaDb('readwrite', (s) => s.delete(id)).catch(() => undefined),
};

/* ---------- alat bantu ---------- */
const b64Blob = (b: string, tipe: string) => {
  const s = atob(b);
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Blob([u], { type: tipe });
};
const TIPE_AUDIO: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
};
const namaBerkas = (s: string) =>
  String(s || 'hasil')
    .replace(/[^\w\- ]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'hasil';
const ringkas = (s: string, n = 48) => {
  const x = String(s || '')
    .trim()
    .replace(/\s+/g, ' ');
  return x.length > n ? `${x.slice(0, n - 1)}…` : x;
};
const bacaFoto = (f: File) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(r.error);
    r.readAsDataURL(f);
  });
const jamHasil = (ms: number) =>
  new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const ekstensi = (tipe: string) =>
  ({ 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'video/mp4': 'mp4', 'image/svg+xml': 'svg' })[tipe] ||
  (tipe.split('/')[1] || 'bin').replace(/[^a-z0-9]/g, '');
const tidur = (ms: number) => new Promise((s) => setTimeout(s, ms));
const labelRasio = (r: string) => {
  const x = String(t(`media.rasio.${r}`));
  return x.startsWith('media.') ? r : x;
};
type GalatLonggar = { status?: number; code?: string } | null | undefined;
// Galat yang artinya permintaan mungkin sudah diproses (dan ditagih) di server: jangan sarankan langsung ulang.
const mungkinDiproses = (e: unknown) => {
  const g = e as GalatLonggar;
  return [502, 504, 524].includes(g?.status ?? -1) || g?.code === 'timeout' || g?.code === 'network_error';
};
const pesanGalatMedia = (e: unknown) => (mungkinDiproses(e) ? t('media.mungkin_diproses') : pesanGalat(e));
const pesanAkhir = (e: unknown) =>
  e instanceof Error && !(e as { code?: string }).code ? e.message : pesanGalatMedia(e);

function bacaJson<T>(k: string, cadangan: T): T {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null') ?? cadangan;
  } catch {
    return cadangan;
  }
}
function tulis(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage penuh/diblokir */
  }
}

/* ---------- komponen kecil ---------- */
/** Label + isian form: <label for> agar nama aksesibel = label. Penghitung di kanan disembunyikan dari pembaca layar. */
function Label({ id, label, kanan, grup }: { id: string; label: string; kanan?: ReactNode; grup?: boolean }) {
  const isi = (
    <>
      <span>{label}</span>
      {kanan ? <span aria-hidden="true">{kanan}</span> : null}
    </>
  );
  return grup ? (
    <div className="label media-label" id={`${id}-l`}>
      {isi}
    </div>
  ) : (
    <label className="label media-label" htmlFor={id} id={`${id}-l`}>
      {isi}
    </label>
  );
}

function GrupChip({
  label,
  daftar,
  nilai,
  onUbah,
}: {
  label: string;
  daftar: [string, string][];
  nilai: string;
  onUbah: (v: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <Label id={id} label={label} grup />
      {/* biome-ignore lint/a11y/useSemanticElements: grup tombol pilihan, sama dengan starter HTML */}
      <div className="media-chip" role="group" aria-labelledby={`${id}-l`}>
        {daftar.map(([v, l]) => (
          <button key={v} type="button" data-nilai={v} aria-pressed={v === nilai} onClick={() => onUbah(v)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

function Hitung({ n, maks, lebih }: { n: number; maks?: number; lebih?: boolean }) {
  return (
    <span className={`media-redup${lebih ? ' media-lebih' : ''}`}>
      {maks ? `${angka(n)}/${angka(maks)}` : angka(n)}
    </span>
  );
}

/* ---------- halaman ---------- */
export default function Media() {
  const { toko } = useSesi();
  const router = useRouter();
  const nyala = Konfigurasi.fitur('media');
  const { data, galat } = useMuat<[Customer, ModelEtalase[]]>(
    () => Promise.all([toko.me.get(), toko.store.models() as Promise<ModelEtalase[]>]),
    [toko],
    { aktif: nyala },
  );

  useEffect(() => {
    if (!nyala) router.replace('/dasbor');
  }, [nyala, router]);

  const kepala = <JudulDasbor judul={t('media.judul')} sub={t('media.sub')} />;
  if (!nyala) return null;
  if (galat)
    return (
      <>
        {kepala}
        <KotakGalat galat={galat} ulang={() => location.reload()} />
      </>
    );
  if (!data)
    return (
      <>
        {kepala}
        <Memuat baris={6} />
      </>
    );
  return (
    <>
      {kepala}
      <Studio toko={toko} p={data[0]} semua={data[1]} />
    </>
  );
}

function Studio({ toko, p, semua }: { toko: Toko; p: Customer; semua: ModelEtalase[] }) {
  const { segarkan } = useSaldoDasbor();

  const perJenis = {} as Record<JenisMedia, ModelMedia[]>;
  for (const [c] of JENIS)
    perJenis[c] = semua.filter(
      (m): m is ModelMedia => modelMedia(m) && m.category === c && (!m.requires_purchase || !!p.has_purchased),
    );
  const adaJenis = JENIS.filter(([c]) => perJenis[c].length);

  const awalan = `${toko.apiUrl}:${p.id}`;
  const kunciAntre = `toko-media-video:${awalan}`;
  const kunciModel = `toko-media-model:${awalan}`;

  const bacaAntre = (): TugasVideo[] => {
    const a = bacaJson<unknown>(kunciAntre, []);
    return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string' && Date.now() - x.t < 86400000) : [];
  };
  const tulisAntre = (a: TugasVideo[]) => tulis(kunciAntre, JSON.stringify(a.slice(-10)));

  /* ---------- keadaan awal (?model= / ?jenis= / pilihan tersimpan) ---------- */
  const [jenis, setJenis] = useState<JenisMedia>(() => {
    const q = new URLSearchParams(location.search);
    const modelAwal = semua.find((m) => m.id === q.get('model'));
    const c = modelAwal?.category as JenisMedia | undefined;
    const qj = q.get('jenis') as JenisMedia | null;
    return (c && perJenis[c]?.length && c) || (qj && perJenis[qj]?.length && qj) || adaJenis[0]?.[0] || 'music';
  });
  const [pilihan, setPilihan] = useState<Record<string, string>>(() => {
    const x = { ...bacaJson<Record<string, string>>(kunciModel, {}) };
    const id = new URLSearchParams(location.search).get('model');
    const modelAwal = semua.find((m) => m.id === id);
    const c = modelAwal?.category as JenisMedia | undefined;
    if (modelAwal && c && perJenis[c]?.some((m) => m.id === modelAwal.id)) x[c] = modelAwal.id;
    return x;
  });
  const [saldo, setSaldo] = useState<Balance | undefined>(p.balance);
  const saldoRef = useRef(saldo);
  saldoRef.current = saldo;

  // Isian
  const [gaya, setGaya] = useState('');
  const [lirik, setLirik] = useState('');
  const [instrumen, setInstrumen] = useState(false);
  const [teks, setTeks] = useState('');
  const [adegan, setAdegan] = useState('');
  const [namaFoto, setNamaFoto] = useState('');
  const fotoRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [suara, setSuara] = useState('');
  const [rasio, setRasio] = useState('');
  const [durasi, setDurasi] = useState('');
  const [galatForm, setGalatForm] = useState('');
  const [sibuk, setSibuk] = useState(false);

  // Hasil
  const [daftar, setDaftar] = useState<Butir[]>([]);
  const nomor = useRef(0);
  const urlBlob = useRef(new Map<string, string>());
  const blobUrl = (a: HasilMedia) => {
    let u = urlBlob.current.get(a.id);
    if (!u) {
      u = URL.createObjectURL(a.blob);
      urlBlob.current.set(a.id, u);
    }
    return u;
  };
  /** Generasi pemasangan: loop video berhenti saat halaman ditinggal (dilanjutkan saat dibuka lagi). */
  const gen = useRef<object | null>(null);

  const idGaya = useId();
  const idLirik = useId();
  const idTeks = useId();
  const idAdegan = useId();
  const idModel = useId();

  const daftarIni = perJenis[jenis] || [];
  const m: ModelMedia | undefined = daftarIni.find((x) => x.id === pilihan[jenis]) || daftarIni[0];
  const md = m?.media || {};

  // Opsi turunan model
  const daftarSuara = md.voices || [];
  const suaraKini = daftarSuara.some((v) => v.id === suara) ? suara : daftarSuara[0]?.id || '';
  const daftarRasio = md.aspect_ratios || [];
  const rasioKini = daftarRasio.includes(rasio) ? rasio : daftarRasio[0] || '';
  const daftarDurasi = md.durations?.length
    ? md.durations
    : md.duration_seconds
      ? [{ seconds: md.duration_seconds, price: m?.price }]
      : [];
  const durasiKini =
    daftarDurasi.length > 1
      ? daftarDurasi.some((d) => String(d.seconds) === durasi)
        ? durasi
        : String(daftarDurasi[0].seconds)
      : '';
  const maksTeks = md.max_characters || 5000;

  // Ganti jenis/model → rasio & durasi kembali ke pilihan pertama, galat form hilang (seperti gambarForm HTML).
  // biome-ignore lint/correctness/useExhaustiveDependencies: dipicu ganti jenis/model
  useEffect(() => {
    setRasio('');
    setDurasi('');
    setGalatForm('');
  }, [jenis, m?.id]);

  function hargaKini(x: ModelMedia, j: JenisMedia = jenis): { rp: number; ket: string; kira?: boolean } {
    const mdx = x.media || {};
    if (j === 'video') {
      const d = (mdx.durations || []).find((y) => String(y.seconds) === durasiKini);
      return { rp: d?.price ?? x.price, ket: x.unit_label || '' };
    }
    if (j === 'speech') {
      const n = teks.trim().length;
      return {
        rp: n ? Math.max(1, Math.ceil((x.price * n) / 1000)) : x.price,
        ket: n ? t('media.n_karakter', { n: angka(n) }) : x.unit_label || '',
        kira: n > 0,
      };
    }
    return { rp: x.price, ket: x.unit_label || '' };
  }

  /* ---------- hasil ---------- */
  function kartuProses(judul: string, ket: string): Pengendali {
    const kunci = `proses-${++nomor.current}`;
    setDaftar((d) => [{ kunci, judul, status: ket }, ...d]);
    const ubah = (f: (x: Butir) => Butir) => setDaftar((d) => d.map((x) => (x.kunci === kunci ? f(x) : x)));
    return {
      status: (s) => ubah((x) => ({ ...x, status: s })),
      galat: (pesan) => ubah((x) => ({ ...x, galat: pesan })),
      jadi: (...a) =>
        setDaftar((d) => d.flatMap((x) => (x.kunci === kunci ? a.map((h) => ({ kunci: h.id, a: h })) : [x]))),
    };
  }

  async function hapusHasil(a: HasilMedia) {
    await db.hapus(a.id);
    const u = urlBlob.current.get(a.id);
    if (u) URL.revokeObjectURL(u);
    urlBlob.current.delete(a.id);
    setDaftar((d) => d.filter((x) => x.kunci !== a.id));
  }

  function pilihJenis(c: JenisMedia) {
    setJenis(c);
    const u = new URL(location.href);
    u.searchParams.set('jenis', c);
    u.searchParams.delete('model');
    history.replaceState(history.state, '', u);
  }

  function pilihModel(id: string) {
    const baru = { ...pilihan, [jenis]: id };
    setPilihan(baru);
    tulis(kunciModel, JSON.stringify(baru));
  }

  function pakaiLagi(a: HasilMedia) {
    const x = a.isian || {};
    if (perJenis[a.jenis]?.some((y) => y.id === a.model)) setPilihan((s) => ({ ...s, [a.jenis]: a.model }));
    if (perJenis[a.jenis]?.length) pilihJenis(a.jenis);
    if (a.jenis === 'music') {
      setGaya(x.prompt || '');
      setLirik(x.lyrics || '');
      setInstrumen(!!x.instrumental);
    } else if (a.jenis === 'speech') setTeks(x.input || '');
    else setAdegan(x.prompt || '');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- pembuatan ---------- */
  const apiKey = useRef<string | null>(null);
  const kunci = async () => {
    apiKey.current ??= await siapkanKunciChat(toko, p.id, t('chat.nama_kunci'));
    return apiKey.current;
  };
  /** Panggil gerbang; kunci dicabut di tempat lain (401) → buat ulang sekali. */
  async function gerbang(i: { path: `/${string}`; body?: unknown; timeoutMs?: number }): Promise<Response> {
    try {
      return await toko.ai.gateway({ ...i, apiKey: await kunci() });
    } catch (e) {
      if ((e as GalatLonggar)?.status !== 401) throw e;
      lupakanKunciChat(toko, p.id);
      apiKey.current = null;
      return toko.ai.gateway({ ...i, apiKey: await kunci() });
    }
  }

  async function saldoSesudah(rpSebelum: number | null | undefined, cadangan: string): Promise<string> {
    const c = await segarkan();
    if (!c) return cadangan;
    const b = c.balance;
    setSaldo(b);
    saldoRef.current = b;
    const selisih = typeof rpSebelum === 'number' && typeof b?.rupiah === 'number' ? rpSebelum - b.rupiah : 0;
    return selisih > 0 ? rupiah(selisih) : cadangan;
  }

  async function simpanHasil(a: Omit<HasilMedia, 'pemilik' | 't'>): Promise<HasilMedia> {
    const lengkap: HasilMedia = { pemilik: awalan, t: Date.now(), ...a };
    await db.simpan(lengkap);
    tulis(`toko-media-ada:${awalan}`, '1');
    // batasi jumlah
    const x = (await db.semua(awalan)).sort((p1, p2) => p2.t - p1.t);
    for (const lama of x.slice(MAKS_HASIL)) await db.hapus(lama.id);
    return lengkap;
  }

  async function buatMusik(x: ModelMedia, c: Pengendali, rpSebelum?: number) {
    const body: { model: string; prompt: string; instrumental?: boolean; lyrics?: string } = {
      model: x.id,
      prompt: gaya.trim(),
    };
    if (instrumen) body.instrumental = true;
    else if (lirik.trim()) body.lyrics = lirik.trim();
    c.status(t('media.proses.music'));
    const r = await gerbang({ path: '/music/generations', body, timeoutMs: 900_000 });
    const j = (await r.json()) as {
      data?: { b64_json?: string; title?: string; duration?: number; format?: string }[];
    };
    if (!Array.isArray(j?.data) || !j.data.length) throw new Error(t('media.hasil_kosong_server'));
    const biayaTeks = await saldoSesudah(rpSebelum, rupiah(x.price));
    const hasil: HasilMedia[] = [];
    for (const [i, y] of j.data.entries()) {
      if (!y?.b64_json) continue;
      const judulLagu = y.title || `${ringkas(body.prompt, 32)} (${i + 1})`;
      hasil.push(
        await simpanHasil({
          id: `m-${Date.now()}-${i}`,
          jenis: 'music',
          model: x.id,
          nama: x.name,
          judul: judulLagu,
          ket: y.duration
            ? `${Math.floor(y.duration / 60)}:${String(Math.round(y.duration % 60)).padStart(2, '0')}`
            : '',
          biaya: i === 0 ? biayaTeks : t('media.termasuk'),
          berkas: namaBerkas(judulLagu),
          isian: { prompt: body.prompt, lyrics: body.lyrics || '', instrumental: !!body.instrumental },
          blob: b64Blob(y.b64_json, TIPE_AUDIO[y.format || ''] || 'audio/mpeg'),
        }),
      );
    }
    if (!hasil.length) throw new Error(t('media.hasil_kosong_server'));
    c.jadi(...hasil);
  }

  async function buatSuara(x: ModelMedia, c: Pengendali, rpSebelum?: number) {
    const body: { model: string; input: string; voice?: string } = { model: x.id, input: teks.trim() };
    if (suaraKini) body.voice = suaraKini;
    c.status(t('media.proses.speech'));
    const r = await gerbang({ path: '/audio/speech', body, timeoutMs: 180_000 });
    const blob = await r.blob();
    const v = (x.media?.voices || []).find((y) => y.id === body.voice);
    c.jadi(
      await simpanHasil({
        id: `s-${Date.now()}`,
        jenis: 'speech',
        model: x.id,
        nama: x.name,
        judul: ringkas(body.input),
        ket: v?.name || '',
        biaya: await saldoSesudah(rpSebelum, rupiah(hargaKini(x, 'speech').rp)),
        berkas: namaBerkas(`suara-${ringkas(body.input, 24)}`),
        isian: { input: body.input },
        blob,
      }),
    );
  }

  async function buatVideo(x: ModelMedia, c: Pengendali, rpSebelum: number | undefined, g: object | null) {
    const body: { model: string; prompt: string; duration?: number; aspect_ratio?: string; image_url?: string } = {
      model: x.id,
      prompt: adegan.trim(),
    };
    if (durasiKini) body.duration = Number(durasiKini);
    else if (x.media?.duration_seconds) body.duration = x.media.duration_seconds;
    if (rasioKini) body.aspect_ratio = rasioKini;
    const f = fotoRef.current?.files?.[0];
    if (f && x.media?.image_input) body.image_url = await bacaFoto(f);
    c.status(t('media.mengirim'));
    const r = await gerbang({ path: '/videos/generations', body, timeoutMs: 120_000 });
    const j = (await r.json()) as { id?: string | number };
    if (!j?.id) throw new Error(t('media.hasil_kosong_server'));
    const tugas: TugasVideo = {
      id: String(j.id),
      model: x.id,
      nama: x.name,
      judul: ringkas(body.prompt),
      ket: [body.aspect_ratio, body.duration ? `${body.duration} ${t('media.detik')}` : ''].filter(Boolean).join(' · '),
      isian: { prompt: body.prompt },
      rp: rpSebelum,
      harga: hargaKini(x, 'video').rp,
      t: Date.now(),
    };
    tulisAntre([...bacaAntre(), tugas]);
    void saldoSesudah(rpSebelum, '');
    await pantauVideo(tugas, c, g);
  }

  async function pantauVideo(tg: TugasVideo, c: Pengendali, g: object | null) {
    c.status(t('media.proses.video'));
    let gagalBeruntun = 0;
    const hidup = () => g !== null && gen.current === g;
    const lepas = () => tulisAntre(bacaAntre().filter((x) => x.id !== tg.id));
    for (let n = 0; n < 240; n++) {
      if (!hidup()) return; // halaman ditinggal: tugas tetap di antrean, dilanjutkan saat dibuka lagi
      let j: { status?: string; failure_reason?: string; error?: { message?: string }; refunded?: boolean } | null =
        null;
      try {
        j = await (await gerbang({ path: `/videos/${encodeURIComponent(tg.id)}`, timeoutMs: 30_000 })).json();
      } catch (e) {
        // 429 / 5xx / jaringan = sementara: video tetap diproses di server.
        const s = (e as GalatLonggar)?.status;
        if (s === 429 || !s || s >= 500) {
          gagalBeruntun++;
          c.status(`${t('media.proses.video')} ${t('media.cek_ulang')}`);
          await tidur(Math.min(60_000, 8000 * 1.5 ** Math.min(gagalBeruntun, 6)));
          continue;
        }
        lepas();
        throw e;
      }
      gagalBeruntun = 0;
      if (j?.status === 'done' || j?.status === 'completed' || j?.status === 'succeeded') {
        const blob = await (
          await gerbang({ path: `/videos/${encodeURIComponent(tg.id)}/content`, timeoutMs: 300_000 })
        ).blob();
        lepas();
        c.jadi(
          await simpanHasil({
            id: `v-${tg.id}`,
            jenis: 'video',
            model: tg.model,
            nama: tg.nama,
            judul: tg.judul,
            ket: tg.ket,
            biaya: await saldoSesudah(tg.rp, tg.harga ? rupiah(tg.harga) : ''),
            berkas: namaBerkas(`video-${tg.judul}`),
            isian: tg.isian,
            blob,
          }),
        );
        return;
      }
      if (!['queued', 'pending', 'rendering', 'processing', 'in_progress', 'running'].includes(j?.status || '')) {
        lepas();
        void saldoSesudah(null, '');
        throw new Error(
          (j?.failure_reason || j?.error?.message || t('media.video_gagal')) +
            (j?.refunded ? ` ${t('media.dikembalikan')}` : ''),
        );
      }
      c.status(t('media.proses.video'));
      await tidur(8000);
    }
    c.galat(t('media.terlalu_lama'));
  }

  const penghalang = !p.email_verified ? 'verifikasi' : !p.balance || p.balance.tokens <= 0 ? 'saldo' : null;

  function periksa(x: ModelMedia): string {
    if (penghalang) return t(p.email_verified ? 'media.perlu_saldo' : 'media.perlu_verifikasi');
    if (jenis === 'music' && !gaya.trim()) return t('media.wajib_gaya');
    if (jenis === 'speech') {
      const n = teks.trim().length;
      if (!n) return t('media.wajib_teks');
      const maks = x.media?.max_characters || 5000;
      if (n > maks) return t('media.terlalu_panjang', { maks: angka(maks) });
    }
    if (jenis === 'video') {
      if (!adegan.trim()) return t('media.wajib_adegan');
      const f = fotoRef.current?.files?.[0];
      if (x.media?.image_input === 'wajib' && !f) return t('media.wajib_foto');
      if (f && f.size > 6 * 1024 * 1024) return t('media.foto_besar');
    }
    return '';
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sibuk || !m) return;
    const x = m;
    const g = periksa(x);
    setGalatForm(g);
    if (g) return;
    const j = jenis;
    // Video berjalan di latar: boleh membuat lagi. Musik/suara: tunggu selesai.
    if (j !== 'video') setSibuk(true);
    const k = JENIS.find(([y]) => y === j)?.[2] || j;
    const c = kartuProses(`${t(`media.tab.${k}`)} · ${x.name}`, t('media.menyiapkan'));
    const rpSebelum = saldoRef.current?.rupiah;
    try {
      if (j === 'music') await buatMusik(x, c, rpSebelum);
      else if (j === 'speech') await buatSuara(x, c, rpSebelum);
      else await buatVideo(x, c, rpSebelum, gen.current);
    } catch (err) {
      c.galat(pesanAkhir(err));
      void saldoSesudah(null, '');
    } finally {
      if (j !== 'video') setSibuk(false);
    }
  }

  // Hasil tersimpan (≤ 7 hari) + video yang belum selesai.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sekali saat halaman dipasang
  useEffect(() => {
    const g = {};
    gen.current = g;
    const peta = urlBlob.current;
    (async () => {
      const tersimpan = (await db.semua(awalan)).sort((a, b) => b.t - a.t);
      if (gen.current !== g) return;
      const tampil: HasilMedia[] = [];
      for (const a of tersimpan) {
        if (Date.now() - a.t > UMUR) await db.hapus(a.id);
        else tampil.push(a);
      }
      if (gen.current !== g) return;
      setDaftar((d) => [
        ...d,
        ...tampil.filter((a) => !d.some((y) => y.kunci === a.id)).map((a) => ({ kunci: a.id, a })),
      ]);
      for (const tg of bacaAntre()) {
        const c = kartuProses(`${t('media.tab.video')} · ${tg.nama}`, t('media.proses.video'));
        pantauVideo(tg, c, g).catch((err) => c.galat(pesanAkhir(err)));
      }
    })();
    return () => {
      if (gen.current === g) gen.current = null;
      for (const u of peta.values()) URL.revokeObjectURL(u);
      peta.clear();
      // Kartu proses milik pemasangan ini tidak dipantau lagi.
      setDaftar((d) => d.filter((x) => 'a' in x));
    };
  }, []);

  if (!adaJenis.length || !m) {
    return (
      <div className="kartu kosong">
        <Ikon nama="musik" />
        <strong>{t('media.kosong_judul')}</strong>
        <p>{t('media.kosong_isi')}</p>
        <Link className="tombol" href="/model">
          {t('media.lihat_model')}
        </Link>
      </div>
    );
  }

  const hb = hargaKini(m);
  const ketSaldo = saldo?.display ? t('media.saldo', { saldo: saldo.display }) : '';
  const ikonJenis = JENIS.find(([c]) => c === jenis)?.[1] || 'musik';

  function ciri(x: ModelMedia): string {
    const mdx = x.media || {};
    if (jenis === 'music') return mdx.songs_per_request ? t('media.ciri_lagu', { n: mdx.songs_per_request }) : '';
    if (jenis === 'speech')
      return [
        mdx.voices_count ? t('media.ciri_suara', { n: mdx.voices_count }) : '',
        mdx.language === 'multi' ? t('media.multi_bahasa') : mdx.language || '',
      ]
        .filter(Boolean)
        .join(' · ');
    return [
      (mdx.durations?.length || 0) > 1
        ? (mdx.durations || []).map((d) => d.seconds).join('/') + t('media.detik_singkat')
        : mdx.duration_seconds
          ? `${mdx.duration_seconds}${t('media.detik_singkat')}`
          : '',
      mdx.resolutions?.[0] || '',
      mdx.image_input === 'wajib' ? t('media.perlu_foto') : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }

  function pemutar(a: HasilMedia) {
    const url = blobUrl(a);
    const tipe = a.blob.type || '';
    if (tipe.startsWith('video/'))
      // biome-ignore lint/a11y/useMediaCaption: hasil AI tanpa teks takarir
      return <video className="media-layar" src={url} controls playsInline preload="metadata" />;
    // biome-ignore lint/performance/noImgElement: blob lokal hasil pembuatan
    if (tipe.startsWith('image/')) return <img className="media-layar" src={url} alt={t('media.contoh_video')} />;
    // biome-ignore lint/a11y/useMediaCaption: hasil AI tanpa teks takarir
    return <audio src={url} controls preload="metadata" />;
  }

  function kartuHasil(a: HasilMedia) {
    const video = a.jenis === 'video';
    return (
      <article key={a.id} className={`media-item${video ? ' media-item-video' : ''}`}>
        {video ? null : (
          <div className="media-sampul" aria-hidden="true">
            <Ikon nama={a.jenis === 'music' ? 'musik' : 'suara'} />
          </div>
        )}
        <div className="media-item-isi">
          {video ? pemutar(a) : null}
          <div className="media-item-judul">
            <strong>{a.judul}</strong>
            <span className="lencana lencana-sukses">
              <span className="titik" />
              {t('media.selesai')}
            </span>
          </div>
          <div className="media-meta">{[a.nama, a.ket, a.biaya, jamHasil(a.t)].filter(Boolean).join(' · ')}</div>
          {video ? null : pemutar(a)}
          <div className="media-aksi">
            <a
              className="tombol tombol-kecil"
              href={blobUrl(a)}
              download={`${a.berkas}.${ekstensi(a.blob.type || '')}`}
            >
              <Ikon nama="unduh" kelas="ikon-kecil" />
              {t('media.unduh')}
            </a>
            {a.isian ? (
              <button type="button" className="tombol tombol-hantu tombol-kecil" onClick={() => pakaiLagi(a)}>
                <Ikon nama="segar" kelas="ikon-kecil" />
                {t('media.pakai_lagi')}
              </button>
            ) : null}
            <button type="button" className="tombol tombol-hantu tombol-kecil" onClick={() => void hapusHasil(a)}>
              <Ikon nama="sampah" kelas="ikon-kecil" />
              {t('media.hapus')}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <>
      {penghalang === 'verifikasi' ? (
        <div className="pesan pesan-peringatan" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Ikon nama="surat" kelas="ikon-kecil" />
          <span style={{ flex: 1 }}>{t('media.perlu_verifikasi')}</span>
          <Link className="tombol tombol-kecil" href="/verifikasi">
            {t('dasbor.verifikasi_tombol')}
          </Link>
        </div>
      ) : null}
      {penghalang === 'saldo' ? (
        <div className="pesan pesan-peringatan" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Ikon nama="dompet" kelas="ikon-kecil" />
          <span style={{ flex: 1 }}>{t('media.perlu_saldo')}</span>
          <Link className="tombol tombol-kecil tombol-utama" href="/dasbor/isi-saldo">
            {t('dasbor.isi_saldo')}
          </Link>
        </div>
      ) : null}
      {adaJenis.length > 1 ? (
        <div className="tab media-tab" role="tablist" aria-label={t('media.jenis')}>
          {adaJenis.map(([c, ik, k]) => (
            <button
              key={c}
              type="button"
              role="tab"
              data-jenis={c}
              aria-selected={c === jenis}
              onClick={() => pilihJenis(c)}
            >
              <Ikon nama={ik} />
              {t(`media.tab.${k}`)}
              <b>{String(perJenis[c].length)}</b>
            </button>
          ))}
        </div>
      ) : null}
      <div className="media-dua">
        <form ref={formRef} className="kartu media-form" noValidate onSubmit={(e) => void kirim(e)}>
          <div>
            <Label id={idModel} label={t('media.model')} grup />
            <div
              className="media-model"
              role="radiogroup"
              aria-label={t('media.model')}
              aria-labelledby={`${idModel}-l`}
            >
              {daftarIni.map((x) => {
                const cr = ciri(x);
                return (
                  // biome-ignore lint/a11y/useSemanticElements: kartu pilihan model bergaya tombol, sama dengan HTML
                  <button
                    key={x.id}
                    type="button"
                    className="media-m"
                    role="radio"
                    aria-checked={x.id === m.id}
                    onClick={() => pilihModel(x.id)}
                  >
                    <LogoModel x={x} />
                    <span className="media-m-nama">
                      <strong>{x.name}</strong>
                      {cr ? <small>{cr}</small> : null}
                    </span>
                    <span className="media-m-harga">
                      <strong>{rupiah(x.price)}</strong>
                      <small>{x.unit_label || ''}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="media-bag" hidden={jenis !== 'music'}>
            <div>
              <Label id={idGaya} label={t('media.gaya')} kanan={<Hitung n={gaya.length} maks={400} />} />
              <input
                id={idGaya}
                className="input"
                maxLength={400}
                placeholder={t('media.gaya_contoh')}
                value={gaya}
                onChange={(e) => setGaya(e.target.value)}
              />
            </div>
            <div className="media-chip">
              {String(t('media.gaya_cepat'))
                .split('|')
                .filter(Boolean)
                .map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      setGaya((v) => (v.trim() ? `${v.trim()}, ${g.toLowerCase()}` : g.toLowerCase()).slice(0, 400))
                    }
                  >
                    {g}
                  </button>
                ))}
            </div>
            <div>
              <Label id={idLirik} label={t('media.lirik')} kanan={<Hitung n={lirik.length} maks={3000} />} />
              <textarea
                id={idLirik}
                className="input"
                rows={6}
                maxLength={3000}
                placeholder={t('media.lirik_contoh')}
                value={lirik}
                onChange={(e) => setLirik(e.target.value)}
              />
            </div>
            <label className="media-saklar">
              <input type="checkbox" checked={instrumen} onChange={(e) => setInstrumen(e.target.checked)} />
              <span>{t('media.instrumental')}</span>
            </label>
          </div>

          <div className="media-bag" hidden={jenis !== 'speech'}>
            {jenis === 'speech' && daftarSuara.length ? (
              <GrupChip
                label={t('media.suara')}
                daftar={daftarSuara.map((v): [string, string] => [String(v.id), v.name || String(v.id)])}
                nilai={suaraKini}
                onUbah={setSuara}
              />
            ) : null}
            <div>
              <Label
                id={idTeks}
                label={t('media.teks')}
                kanan={<Hitung n={teks.length} maks={maksTeks} lebih={jenis === 'speech' && teks.length > maksTeks} />}
              />
              <textarea
                id={idTeks}
                className="input"
                rows={6}
                maxLength={jenis === 'speech' ? maksTeks : undefined}
                placeholder={t('media.teks_contoh')}
                value={teks}
                onChange={(e) => setTeks(e.target.value)}
              />
            </div>
          </div>

          <div className="media-bag" hidden={jenis !== 'video'}>
            <div>
              <Label id={idAdegan} label={t('media.adegan')} kanan={<Hitung n={adegan.length} maks={1500} />} />
              <textarea
                id={idAdegan}
                className="input"
                rows={4}
                maxLength={1500}
                placeholder={t('media.adegan_contoh')}
                value={adegan}
                onChange={(e) => setAdegan(e.target.value)}
              />
            </div>
            {jenis === 'video' && daftarDurasi.length > 1 ? (
              <GrupChip
                label={t('media.durasi')}
                daftar={daftarDurasi.map((d) => [
                  String(d.seconds),
                  `${d.seconds} ${t('media.detik')} · ${rupiah(d.price)}`,
                ])}
                nilai={durasiKini}
                onUbah={setDurasi}
              />
            ) : null}
            {jenis === 'video' && daftarRasio.length ? (
              <GrupChip
                label={t('media.rasio_judul')}
                daftar={daftarRasio.map((r) => [r, labelRasio(r)])}
                nilai={rasioKini}
                onUbah={setRasio}
              />
            ) : null}
            <div hidden={jenis !== 'video' || !md.image_input}>
              <div className="label media-label">
                <span>{t('media.foto')}</span>
                <span className="media-redup">
                  {md.image_input === 'wajib' ? t('media.wajib') : t('media.opsional')}
                </span>
              </div>
              <label className="media-unggah">
                <Ikon nama="gambar" />
                <span>{namaFoto || t('media.foto_pilih')}</span>
                <input
                  ref={fotoRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="media-berkas"
                  onChange={(e) => setNamaFoto(e.target.files?.[0]?.name || '')}
                />
              </label>
            </div>
          </div>

          <div className="media-biaya">
            <span>
              {t('media.perkiraan')}
              <br />
              <small>{[hb.ket, ketSaldo].filter(Boolean).join(' · ')}</small>
            </span>
            <b>{(hb.kira ? '± ' : '') + rupiah(hb.rp)}</b>
          </div>
          {galatForm ? (
            <p className="media-galat" role="alert">
              {galatForm}
            </p>
          ) : null}
          <button type="submit" className="tombol tombol-utama media-kirim" disabled={sibuk}>
            <Ikon nama={ikonJenis} kelas="ikon-kecil" />
            <span>{t(`media.buat.${jenis}`)}</span>
          </button>
          <p className="media-catatan">
            <Ikon nama="info" kelas="ikon-kecil" />
            <span>{t(`media.catatan.${jenis}`)}</span>
          </p>
        </form>

        <section className="kartu media-hasil" aria-live="polite" aria-label={t('media.hasil')}>
          <div className="media-hasil-k">
            <h2>{t('media.hasil')}</h2>
            <small>{t('media.hasil_ket')}</small>
          </div>
          <p className="media-kosong" hidden={daftar.length > 0}>
            {t('media.hasil_kosong')}
          </p>
          <div className="media-daftar">
            {daftar.map((x) =>
              'a' in x ? (
                kartuHasil(x.a)
              ) : x.galat ? (
                <article key={x.kunci} className="media-item media-item-proses">
                  <div className="pesan pesan-galat" role="alert">
                    <Ikon nama="peringatan" kelas="ikon-kecil" />
                    <span style={{ flex: 1 }}>
                      <strong>{x.judul}</strong>
                      <br />
                      {x.galat}
                    </span>
                    <button
                      type="button"
                      className="tombol tombol-hantu tombol-kecil"
                      onClick={() => setDaftar((d) => d.filter((y) => y.kunci !== x.kunci))}
                    >
                      {t('umum.tutup')}
                    </button>
                  </div>
                </article>
              ) : (
                <article key={x.kunci} className="media-item media-item-proses" aria-busy="true">
                  <div className="media-proses">
                    <span className="media-putar" aria-hidden="true" />
                    <div>
                      <strong>{x.judul}</strong>
                      <small>
                        <span>{x.status}</span>
                      </small>
                    </div>
                  </div>
                </article>
              ),
            )}
          </div>
        </section>
      </div>
    </>
  );
}
