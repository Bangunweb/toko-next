'use client';
// Daftar model: tab jenis + jumlah, saring penyedia berlogo / rentang harga / akses, cari, urut, 20 per halaman.
// Parameter alamat: ?jenis=text|image|video|music|audio|embedding, ?penyedia=a,b, ?q=, ?urut=murah|mahal|nama.
// ?id=<id> (tautan gaya starter HTML) dialihkan ke /model/<id>. MILIK ANDA.
import type { Model as ModelApi } from '@bangunweb/toko';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { angka, rupiah } from '@/inti/format';
import { useModel } from '@/inti/hooks';
import {
  adalahJenis,
  hargaUrut,
  hitungPerJenis,
  type Jenis,
  jenis as jenisModel,
  kelompokPenyedia,
  type ModelEtalase,
  media,
  penyedia,
  URUTAN,
  urlDetail,
} from '@/inti/katalog';
import { t } from '@/inti/teks';
import { ikonJenis, LogoModel, salinTeks } from '../Etalase';
import { Ikon } from '../ikon';
import { KotakGalat, Memuat } from '../Komponen';
import { useToast } from '../Toast';

const PER_HALAMAN = 20;
const BATAS_PENYEDIA = 11;
const URUT = ['bawaan', 'murah', 'mahal', 'nama'] as const;
type Urut = (typeof URUT)[number];
const RENTANG: [string, (n: number) => boolean][] = [
  ['bawah', (n) => n < 1000],
  ['tengah', (n) => n >= 1000 && n <= 10000],
  ['atas', (n) => n > 10000],
];

export default function Model({ awal }: { awal: ModelApi[] | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const hasil = useModel(undefined, awal);
  const models = (hasil.data || []) as ModelEtalase[];
  const [jenis, setJenis] = useState<Jenis | 'semua'>('semua');
  const [q, setQ] = useState('');
  const [cari, setCari] = useState('');
  const [pilihPenyedia, setPilihPenyedia] = useState<Set<string>>(new Set());
  const [harga, setHarga] = useState<Set<string>>(new Set());
  const [sembunyiKhusus, setSembunyiKhusus] = useState(false);
  const [urut, setUrut] = useState<Urut>('bawaan');
  const [hal, setHal] = useState(1);
  const [semuaPenyedia, setSemuaPenyedia] = useState(false);
  const [saringBuka, setSaringBuka] = useState(false);
  const [siap, setSiap] = useState(false);
  const tabRef = useRef<HTMLDivElement>(null);

  // Pilihan awal dari alamat (sekali, sesudah halaman tampil).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const id = p.get('id');
    if (id) {
      router.replace(urlDetail(id));
      return;
    }
    const j = p.get('jenis');
    if (adalahJenis(j)) setJenis(j);
    const x = (p.get('q') || '').trim();
    setQ(x);
    setCari(x);
    setPilihPenyedia(new Set((p.get('penyedia') || '').split(',').filter(Boolean)));
    const u = p.get('urut');
    if ((URUT as readonly string[]).includes(u || '')) setUrut(u as Urut);
    setSiap(true);
  }, [router]);

  // Ketik cari → saring sesudah jeda singkat.
  useEffect(() => {
    const x = setTimeout(() => {
      setQ(cari.trim());
      setHal(1);
    }, 120);
    return () => clearTimeout(x);
  }, [cari]);

  // Simpan pilihan di alamat (bisa dibagikan), tanpa menambah riwayat.
  useEffect(() => {
    if (!siap) return;
    const p = new URLSearchParams();
    if (jenis !== 'semua') p.set('jenis', jenis);
    if (pilihPenyedia.size) p.set('penyedia', [...pilihPenyedia].join(','));
    if (q) p.set('q', q);
    if (urut !== 'bawaan') p.set('urut', urut);
    const s = p.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${s ? `?${s}` : ''}`);
  }, [siap, jenis, pilihPenyedia, q, urut]);

  const semuaP = kelompokPenyedia(models);
  const perJenis = hitungPerJenis(models);
  const jenisAda = URUTAN.filter((j) => perJenis[j]);

  function cocokDasar(m: ModelEtalase) {
    if (q) {
      const p = penyedia(m);
      if (!`${m.name} ${m.id} ${p.nama} ${m.family || ''}`.toLowerCase().includes(q.toLowerCase())) return false;
    }
    if (sembunyiKhusus && m.requires_purchase) return false;
    if (harga.size) {
      const n = hargaUrut(m);
      if (!RENTANG.some(([k, f]) => harga.has(k) && f(n))) return false;
    }
    return true;
  }
  const cocokJenis = (m: ModelEtalase) => jenis === 'semua' || jenisModel(m) === jenis;
  const cocokPenyedia = (m: ModelEtalase) => !pilihPenyedia.size || pilihPenyedia.has(penyedia(m).kunci);

  const ubah =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setHal(1);
    };
  const alih = (s: Set<string>, k: string, ya: boolean) => {
    const o = new Set(s);
    if (ya) o.add(k);
    else o.delete(k);
    return o;
  };

  /* --- tab jenis --- */
  const dasarTab = models.filter((m) => cocokDasar(m) && cocokPenyedia(m));
  const hitTab = hitungPerJenis(dasarTab);

  /* --- saring --- */
  const dasarSaring = models.filter((m) => cocokDasar(m) && cocokJenis(m));
  const hitPenyedia = new Map<string, number>();
  for (const m of dasarSaring) {
    const k = penyedia(m).kunci;
    hitPenyedia.set(k, (hitPenyedia.get(k) || 0) + 1);
  }
  const daftarP = semuaP
    .filter((p) => hitPenyedia.get(p.kunci) || pilihPenyedia.has(p.kunci))
    .sort((a, b) => (hitPenyedia.get(b.kunci) || 0) - (hitPenyedia.get(a.kunci) || 0));
  const tampilP = semuaPenyedia ? daftarP : daftarP.slice(0, BATAS_PENYEDIA);
  const dasarHarga = models.filter((m) => cocokJenis(m) && cocokPenyedia(m) && (!q || cocokDasar(m)));
  const centang = (key: string, checked: boolean, onChange: (ya: boolean) => void, ...isi: ReactNode[]) => (
    <li key={key}>
      <label>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {isi}
      </label>
    </li>
  );

  /* --- tabel --- */
  const urutkan = (d: ModelEtalase[]) => {
    const o = d.slice();
    if (urut === 'murah') o.sort((a, b) => hargaUrut(a) - hargaUrut(b));
    else if (urut === 'mahal')
      o.sort((a, b) => {
        const x = hargaUrut(a);
        const y = hargaUrut(b);
        return (Number.isFinite(y) ? y : -1) - (Number.isFinite(x) ? x : -1);
      });
    else if (urut === 'nama') o.sort((a, b) => a.name.localeCompare(b.name));
    return o;
  };
  const tampil = urutkan(models.filter((m) => cocokDasar(m) && cocokJenis(m) && cocokPenyedia(m)));
  const semuaMedia = tampil.length > 0 && tampil.every((m) => media(m));
  const jumlahHal = Math.max(1, Math.ceil(tampil.length / PER_HALAMAN));
  const halIni = Math.min(hal, jumlahHal);
  const potong = tampil.slice((halIni - 1) * PER_HALAMAN, halIni * PER_HALAMAN);
  const angkaHal: (number | '…')[] = [];
  for (let i = 1; i <= jumlahHal; i++) {
    if (i === 1 || i === jumlahHal || Math.abs(i - halIni) <= 1) angkaHal.push(i);
    else if (angkaHal[angkaHal.length - 1] !== '…') angkaHal.push('…');
  }
  const keHal = (n: number) => {
    setHal(n);
    tabRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const satuHarga = (nilai: string, satuan?: string | null) => (
    <span className="harga-sel">
      <strong>{nilai}</strong>
      {satuan ? <small>{satuan}</small> : null}
    </span>
  );
  const selHarga = (m: ModelEtalase) => {
    if (media(m)) {
      return (
        <>
          <td
            className={`kanan${semuaMedia ? '' : ' sel-lebar'}`}
            colSpan={semuaMedia ? undefined : 2}
            data-label={t('model.kol_harga')}
          >
            {satuHarga(rupiah(m.price), m.unit_label)}
          </td>
          {semuaMedia ? (
            <td className="kanan" data-label={t('model.satuan')}>
              {m.unit || '-'}
            </td>
          ) : null}
        </>
      );
    }
    const sel = (n: number | null | undefined) =>
      typeof n === 'number' ? satuHarga(rupiah(n), t('model.per_jt')) : '-';
    return (
      <>
        <td className="kanan" data-label={t('model.masuk')}>
          {sel(m.input_per_million)}
        </td>
        <td className="kanan" data-label={t('model.keluar')}>
          {sel(m.output_per_million)}
        </td>
      </>
    );
  };

  const isiTabel =
    !hasil.data && hasil.galat ? (
      <KotakGalat galat={hasil.galat} ulang={hasil.muatUlang} />
    ) : !hasil.data ? (
      <Memuat baris={6} />
    ) : null;

  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <div>
            <h1>{t('model.judul_v2')}</h1>
            <p>{t('model.sub_v2', { n: angka(models.length), p: angka(semuaP.length) })}</p>
          </div>
          <label className="cari">
            <Ikon nama="cari" />
            <input
              className="input"
              type="search"
              placeholder={t('model.cari_v2')}
              aria-label={t('model.cari_v2')}
              value={cari}
              onChange={(e) => setCari(e.target.value)}
            />
          </label>
        </div>
      </section>
      <div className="wadah">
        {/* biome-ignore lint/a11y/useSemanticElements: kelompok tombol pilihan jenis (bukan fieldset) */}
        <div className="tab" role="group" aria-label={t('model.kol_jenis')} ref={tabRef}>
          {(['semua', ...jenisAda] as const).map((j) => (
            <button key={j} type="button" aria-pressed={j === jenis} onClick={() => ubah(setJenis)(j)}>
              <Ikon nama={j === 'semua' ? 'kisi' : ikonJenis(j)} />
              {j === 'semua' ? t('model.semua') : t(`model.jenis.${j}`)}
              <b>{angka(j === 'semua' ? dasarTab.length : hitTab[j] || 0)}</b>
            </button>
          ))}
        </div>
        <div className="model-tata">
          <aside
            className={`model-saring${saringBuka ? ' buka' : ''}`}
            id="model-saring"
            aria-label={t('model.saring')}
          >
            <section>
              <h2>{t('model.saring_penyedia')}</h2>
              <ul className="saring-daftar">
                {tampilP.map((p) =>
                  centang(
                    p.kunci,
                    pilihPenyedia.has(p.kunci),
                    (ya) => ubah(setPilihPenyedia)(alih(pilihPenyedia, p.kunci, ya)),
                    <LogoModel key="l" x={p} />,
                    <span key="n">{p.nama}</span>,
                    <small key="j">{angka(hitPenyedia.get(p.kunci) || 0)}</small>,
                  ),
                )}
              </ul>
              {daftarP.length > BATAS_PENYEDIA ? (
                <button
                  type="button"
                  className="tautan-tombol"
                  style={{ marginTop: 8 }}
                  onClick={() => setSemuaPenyedia(!semuaPenyedia)}
                >
                  {semuaPenyedia
                    ? t('model.lebih_sedikit')
                    : t('model.tampilkan_lagi', { n: daftarP.length - BATAS_PENYEDIA })}
                </button>
              ) : null}
            </section>
            <section>
              <h2>{t('model.saring_harga')}</h2>
              <ul className="saring-daftar">
                {RENTANG.map(([k, f]) =>
                  centang(
                    k,
                    harga.has(k),
                    (ya) => ubah(setHarga)(alih(harga, k, ya)),
                    <span key="n">{t(`model.rentang_${k}`)}</span>,
                    <small key="j">{angka(dasarHarga.filter((m) => f(hargaUrut(m))).length)}</small>,
                  ),
                )}
              </ul>
            </section>
            {models.some((m) => m.requires_purchase) ? (
              <section>
                <h2>{t('model.saring_akses')}</h2>
                <ul className="saring-daftar">
                  <li>
                    <label className="centang">
                      <input
                        type="checkbox"
                        checked={sembunyiKhusus}
                        onChange={(e) => ubah(setSembunyiKhusus)(e.target.checked)}
                      />
                      <span style={{ whiteSpace: 'normal' }}>{t('model.sembunyi_khusus')}</span>
                    </label>
                  </li>
                </ul>
              </section>
            ) : null}
          </aside>
          <div style={{ minWidth: 0 }}>
            <div className="model-alat">
              <span className="redup" aria-live="polite">
                {t('model.menampilkan', {
                  n: angka(potong.length),
                  total: angka(tampil.length),
                  jenis: jenis === 'semua' ? '' : ` ${t(`model.jenis.${jenis}`).toLowerCase()}`,
                })}
              </span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className="tombol tombol-kecil saring-hp"
                  aria-controls="model-saring"
                  aria-expanded={saringBuka}
                  onClick={() => setSaringBuka(!saringBuka)}
                >
                  <Ikon nama="saring" kelas="ikon-kecil" />
                  {t('model.saring')}
                </button>
                <select
                  className="input"
                  aria-label={t('model.urut')}
                  value={urut}
                  onChange={(e) => ubah(setUrut)(e.target.value as Urut)}
                >
                  {URUT.map((k) => (
                    <option key={k} value={k}>
                      {t(`model.urut_${k}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {isiTabel || (
              <div className="kartu">
                <div className="tabel-bungkus">
                  <table className="tabel tabel-hp model-tabel">
                    <thead>
                      <tr>
                        <th scope="col">{t('model.kol_model')}</th>
                        <th scope="col">{t('model.kol_penyedia')}</th>
                        {semuaMedia ? (
                          <>
                            <th scope="col" className="kanan">
                              {t('model.kol_harga')}
                            </th>
                            <th scope="col" className="kanan">
                              {t('model.satuan')}
                            </th>
                          </>
                        ) : (
                          <>
                            <th scope="col" className="kanan">
                              {t('model.masuk')}
                            </th>
                            <th scope="col" className="kanan">
                              {t('model.keluar')}
                            </th>
                          </>
                        )}
                        <th scope="col" className="sempit">
                          <span className="sr-only">{t('model.detail')}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {potong.map((m) => {
                        const url = urlDetail(m);
                        return (
                          <tr
                            key={m.id}
                            className="bisa-klik"
                            onClick={(e) => {
                              if (!(e.target as HTMLElement).closest('a,button')) router.push(url);
                            }}
                          >
                            <td>
                              <div className="model-sel">
                                <LogoModel x={m} kelas="logo-ai-besar" />
                                <div>
                                  <Link href={url}>{m.name}</Link>
                                  {m.requires_purchase ? (
                                    <span className="lencana lencana-peringatan" style={{ marginLeft: 8 }}>
                                      {t('model.khusus_pembeli')}
                                    </span>
                                  ) : null}
                                  <div>
                                    <button
                                      type="button"
                                      className="model-id"
                                      title={t('model.salin_id')}
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        await salinTeks(m.id);
                                        toast(t('umum.tersalin'));
                                      }}
                                    >
                                      {m.id}
                                      <Ikon nama="salin" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="sel-penyedia" data-label={t('model.kol_penyedia')}>
                              {penyedia(m).nama || '-'}
                            </td>
                            {selHarga(m)}
                            <td className="sempit tanpa-label redup" aria-hidden="true">
                              <Ikon nama="panah" kelas="ikon-kecil" />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="kosong" hidden={tampil.length > 0}>
                  <Ikon nama="cari" />
                  <span>{t('model.kosong')}</span>
                </div>
              </div>
            )}
            <div className="halaman-nomor">
              <span>{t('model.halaman_dari', { n: halIni, total: jumlahHal })}</span>
              {jumlahHal > 1 ? (
                <div>
                  <button
                    type="button"
                    disabled={halIni <= 1}
                    aria-label={t('model.sebelumnya')}
                    onClick={() => keHal(halIni - 1)}
                  >
                    <Ikon nama="panah_kiri" kelas="ikon-kecil" />
                  </button>
                  {angkaHal.map((n, i) =>
                    n === '…' ? (
                      // biome-ignore lint/suspicious/noArrayIndexKey: pemisah statis
                      <span key={`p${i}`} className="redup" style={{ alignSelf: 'center' }}>
                        …
                      </span>
                    ) : (
                      <button
                        key={n}
                        type="button"
                        aria-current={n === halIni ? 'page' : undefined}
                        onClick={() => keHal(n)}
                      >
                        {String(n)}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    disabled={halIni >= jumlahHal}
                    aria-label={t('model.berikutnya')}
                    onClick={() => keHal(halIni + 1)}
                  >
                    <Ikon nama="panah" kelas="ikon-kecil" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
