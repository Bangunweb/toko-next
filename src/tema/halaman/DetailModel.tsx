'use client';
// Detail model: spesifikasi, cara kerja, parameter, daftar suara, contoh kode, model mirip, harga + jumlah per paket.
// MILIK ANDA.
import type { Model as ModelApi, PackageList } from '@bangunweb/toko';
import Link from 'next/link';
import { angka, ringkas, rupiah } from '@/inti/format';
import { useModel, usePaket } from '@/inti/hooks';
import {
  hargaRingkas,
  type InfoMedia,
  jenis as jenisModel,
  type ModelEtalase,
  media,
  nilaiSaldo,
  opsiMedia,
  type PaketEtalase,
  penyedia,
  urlDetail,
} from '@/inti/katalog';
import { Konfigurasi } from '@/inti/konfigurasi';
import { useSesi } from '@/inti/sesi';
import { t, tDaftar } from '@/inti/teks';
import { KodeInteraktif, LogoModel, useAjak, useSalin } from '../Etalase';
import { Ikon } from '../ikon';
import { KotakGalat, Memuat } from '../Komponen';

interface Param {
  nama: string;
  tipe: string;
  ket: string;
  wajib?: boolean;
  syarat?: string;
}

function cekSyarat(syarat: string, md: InfoMedia) {
  if (syarat === 'durasi') return !!(md.duration_seconds || md.durations?.length);
  if (syarat === 'rasio') return !!md.aspect_ratios?.length;
  if (syarat === 'foto') return !!md.image_input && md.image_input !== 'tidak';
  if (syarat === 'suara') return !!md.voices?.length;
  return true;
}

/** Keterangan parameter: {model}, {durasi}, {rasio}, {suara}, {batas} diganti data model. */
function isiParam(ket: string, m: ModelEtalase, md: InfoMedia) {
  return String(ket || '').replace(/\{(\w+)\}/g, (_, k: string) => {
    if (k === 'model') return m.id;
    if (k === 'durasi')
      return md.duration_seconds ? String(md.duration_seconds) : (md.durations || []).map((d) => d.seconds).join(', ');
    if (k === 'rasio') return (md.aspect_ratios || []).join(', ');
    if (k === 'suara') return md.voices?.[0]?.id || '';
    if (k === 'batas') return md.max_characters ? angka(md.max_characters) : '';
    return '';
  });
}

/** Teks opsional: '' bila kunci tidak ada di teks tema maupun bawaan. */
function tAda(jalur: string): string {
  const v = t(jalur);
  return v === jalur ? '' : v;
}

function ChipSuara({ v }: { v: { id: string; name?: string } }) {
  const [tersalin, salin] = useSalin();
  return (
    <button type="button" className="chip" title={t('model.salin_id')} onClick={() => salin(v.id)}>
      <span>{tersalin ? t('umum.tersalin') : v.name || v.id}</span>
      {v.name && v.name !== v.id ? <b className="mono">{v.id}</b> : null}
    </button>
  );
}

export default function DetailModel({
  id,
  awal,
  paketAwal,
}: {
  id: string;
  awal: ModelApi[] | null;
  paketAwal: PackageList | null;
}) {
  const { toko, store } = useSesi();
  const ajak = useAjak();
  const hasil = useModel(undefined, awal);
  const dataPaket = usePaket(paketAwal).data;
  const models = (hasil.data || []) as ModelEtalase[];

  if (!hasil.data) {
    return (
      <div className="wadah" style={{ padding: '48px 32px' }}>
        {hasil.galat ? <KotakGalat galat={hasil.galat} ulang={hasil.muatUlang} /> : <Memuat baris={6} />}
      </div>
    );
  }
  const m = models.find((x) => x.id === id);
  if (!m) {
    return (
      <section className="tak-ada">
        <div className="wadah">
          <div className="kode-besar">404</div>
          <h1>{t('detail.tak_ada')}</h1>
          <p>{t('detail.tak_ada_isi', { id })}</p>
          <div className="hero-aksi">
            <Link className="tombol tombol-utama" href="/model">
              {t('detail.ke_daftar')}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const j = jenisModel(m);
  const p = penyedia(m);
  const md: InfoMedia = m.media || {};
  const baseUrl = store?.ai_base_url || `${toko.apiUrl}/v1`;
  const namaJenis = t(`model.jenis.${j}`);

  // Spesifikasi
  const spek: [string, string][] = [[t('detail.jenis'), namaJenis]];
  if (p.nama) spek.push([t('detail.penyedia'), p.nama]);
  if (j === 'video') {
    if ((md.durations?.length || 0) > 1)
      spek.push([
        t('detail.durasi'),
        (md.durations || []).map((d) => t('detail.n_detik', { n: d.seconds })).join(' · '),
      ]);
    else if (md.duration_seconds) spek.push([t('detail.durasi'), t('detail.n_detik', { n: md.duration_seconds })]);
    if (md.aspect_ratios?.length) spek.push([t('detail.rasio'), md.aspect_ratios.join(' · ')]);
    if (md.resolutions?.length) spek.push([t('detail.resolusi'), md.resolutions.join(' · ')]);
    if (md.image_input) spek.push([t('detail.foto_awal'), t(`detail.foto.${md.image_input}`)]);
  } else if (j === 'music') {
    if (md.songs_per_request) spek.push([t('detail.lagu'), String(md.songs_per_request)]);
    if (md.formats?.length) spek.push([t('detail.format'), md.formats.join(' · ').toUpperCase()]);
  } else if (j === 'audio') {
    if (md.voices_count) spek.push([t('detail.jumlah_suara'), angka(md.voices_count)]);
    if (md.max_characters) spek.push([t('detail.batas'), t('detail.n_karakter', { n: angka(md.max_characters) })]);
    if (md.language) spek.push([t('detail.bahasa'), md.language === 'multi' ? t('detail.multi_bahasa') : md.language]);
  } else if (m.context) spek.push([t('detail.konteks'), t('detail.n_token', { n: ringkas(m.context) })]);

  const alur = tDaftar<{ judul: string; kode?: string }>(`detail.alur.${j}`);
  const parameter = tDaftar<Param>(`detail.param.${j}`).filter((x) => !x.syarat || cekSyarat(x.syarat, md));

  // Model mirip: jenis sama, penyedia sama dulu.
  const mirip = models
    .filter((x) => x.id !== m.id && jenisModel(x) === j)
    .sort((a, b) => (penyedia(a).kunci === p.kunci ? 0 : 1) - (penyedia(b).kunci === p.kunci ? 0 : 1))
    .slice(0, 4);

  // Harga
  const paketNilai = ((dataPaket?.packages || []) as PaketEtalase[]).filter((x) => nilaiSaldo(x) !== null);
  const adalahMedia = media(m);
  // v1.6: model musik/suara/video bisa langsung dicoba di dasbor/media.
  const kategori = m.category;
  const bisaBuat =
    adalahMedia &&
    (kategori === 'music' || kategori === 'speech' || kategori === 'video') &&
    Konfigurasi.fitur('media');
  const alamatBuat = `/dasbor/media?model=${encodeURIComponent(m.id)}`;
  const rincianHarga = adalahMedia ? (
    <>
      <div className="besar">{rupiah(m.price)}</div>
      <span className="redup">
        {[m.unit_label, j === 'video' && md.duration_seconds ? t('detail.n_detik', { n: md.duration_seconds }) : null]
          .filter(Boolean)
          .join(' ')}
        {j === 'video' && md.duration_seconds
          ? ` · ±${rupiah(Math.round(m.price / md.duration_seconds))} ${t('detail.per_detik')}`
          : ''}
      </span>
    </>
  ) : (
    <>
      <div className="dua">
        <div>
          <small className="redup">{t('model.masuk')}</small>
          <strong>{typeof m.input_per_million === 'number' ? rupiah(m.input_per_million) : '-'}</strong>
        </div>
        <div>
          <small className="redup">{t('model.keluar')}</small>
          <strong>{typeof m.output_per_million === 'number' ? rupiah(m.output_per_million) : '-'}</strong>
        </div>
      </div>
      <span className="redup kecil">{t('detail.per_jt_token')}</span>
    </>
  );
  // Video dengan beberapa pilihan durasi: harga tiap durasi (dari server, sudah final).
  const durasiBerharga = j === 'video' ? (md.durations || []).filter((d) => typeof d.price === 'number') : [];
  const perDurasi =
    durasiBerharga.length > 1 ? (
      <div className="per-paket">
        <small>{t('detail.harga_durasi')}</small>
        {durasiBerharga.map((d) => (
          <div key={d.seconds} className="baris">
            <span>{t('detail.n_detik', { n: d.seconds })}</span>
            <strong>{rupiah(d.price)}</strong>
          </div>
        ))}
      </div>
    ) : null;
  const harga = m.price || 0;
  const perPaket =
    adalahMedia && harga > 0 && paketNilai.length ? (
      <div className="per-paket">
        <small>{t('detail.per_paket', { satuan: (m.unit || '').replace(/_/g, ' ') || t('detail.kali') })}</small>
        {paketNilai
          .filter((x) => Math.floor((x.balance_value as number) / harga) >= 1)
          .slice(0, 4)
          .map((x) => {
            const n = Math.floor((x.balance_value as number) / harga);
            return (
              <div key={x.slug} className="baris">
                <span>{`${x.name} · ${t('detail.saldo')} ${x.display_value}`}</span>
                <strong>{['video', 'gambar'].includes(m.unit || '') ? `${angka(n)} ${m.unit}` : angka(n)}</strong>
              </div>
            );
          })}
      </div>
    ) : null;
  const catatan = tAda(`detail.catatan.${j}`);

  return (
    <div className="wadah">
      <nav className="remah" aria-label={t('detail.remah')}>
        <Link href="/model">{t('model.judul_v2')}</Link>
        <Ikon nama="panah" />
        <Link href={`/model?jenis=${j}`}>{namaJenis}</Link>
        <Ikon nama="panah" />
        <span aria-current="page">{m.name}</span>
      </nav>
      <div className="detail-tata">
        <div className="detail-utama">
          <div className="detail-judul">
            <span className="logo-ai-bingkai">
              <LogoModel x={m} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h1>{m.name}</h1>
              <SalinId id={m.id} />
              {m.requires_purchase ? (
                <span className="lencana lencana-peringatan" style={{ marginLeft: 8 }}>
                  {t('model.khusus_pembeli')}
                </span>
              ) : null}
            </div>
          </div>
          <p className="detail-desk">
            {m.description || t(`detail.desk.${j}`, { nama: m.name, penyedia: p.nama || store?.name || '' })}
          </p>
          <div className="kartu detail-harga-hp">
            <div>{rincianHarga}</div>
            {bisaBuat ? (
              <Link className="tombol tombol-utama" href={ajak(alamatBuat)}>
                {t(`detail.buat_media.${kategori}`)}
              </Link>
            ) : (
              <Link className="tombol tombol-utama" href={ajak('/dasbor/isi-saldo')}>
                {t('dasbor.isi_saldo')}
              </Link>
            )}
          </div>
          <div className="spek">
            {spek.map(([a, b]) => (
              <div key={a}>
                <small>{a}</small>
                <strong>{b}</strong>
              </div>
            ))}
          </div>
          {alur.length ? (
            <section>
              <h2>{t('detail.cara_kerja')}</h2>
              <ol className="alur">
                {alur.map((a, i) => (
                  <li key={a.judul}>
                    <small>{t('detail.langkah_n', { n: i + 1 })}</small>
                    <strong>{a.judul}</strong>
                    {a.kode ? <code>{a.kode}</code> : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          {parameter.length ? (
            <section>
              <h2>{t('detail.parameter')}</h2>
              <div className="kartu">
                <div className="tabel-bungkus">
                  <table className="tabel">
                    <thead>
                      <tr>
                        <th scope="col">{t('detail.kol_nama')}</th>
                        <th scope="col">{t('detail.kol_tipe')}</th>
                        <th scope="col">{t('detail.kol_ket')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parameter.map((x) => (
                        <tr key={x.nama}>
                          <td>
                            <code className="mono">{x.nama}</code>
                          </td>
                          <td className="redup">
                            <code className="mono">{x.tipe}</code>
                          </td>
                          <td>
                            {x.wajib ? <strong>{`${t('detail.wajib')} `}</strong> : null}
                            {isiParam(x.ket, m, md)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          ) : null}
          {j === 'audio' && md.voices?.length ? (
            <section>
              <h2>{t('detail.suara_judul')}</h2>
              <div className="suara-daftar">
                {md.voices.map((v) => (
                  <ChipSuara key={v.id} v={v} />
                ))}
              </div>
            </section>
          ) : null}
          <section id="kode">
            <h2>{t('detail.contoh_kode')}</h2>
            <KodeInteraktif base={baseUrl} jenis={[[j, m]]} opsiKode={() => opsiMedia(m)} />
          </section>
          {mirip.length ? (
            <section>
              <h2>{t('detail.mirip', { jenis: namaJenis.toLowerCase() })}</h2>
              <div className="model-mirip">
                {mirip.map((x) => {
                  const hr = hargaRingkas(x);
                  return (
                    <Link key={x.id} href={urlDetail(x)}>
                      <LogoModel x={x} kelas="logo-ai-besar" />
                      <strong>{x.name}</strong>
                      <small>{penyedia(x).nama || x.id}</small>
                      {hr ? (
                        <b>
                          {hr.nilai}{' '}
                          <small className="redup">
                            {media(x) ? `/${(x.unit_label || '').replace(/^per\s+/i, '')}` : t('model.per_jt_pendek')}
                          </small>
                        </b>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
        <aside className="detail-samping">
          <div className="kartu detail-harga">
            <div>
              <span className="lencana lencana-merek">{t('detail.harga_final')}</span>
            </div>
            <div style={{ display: 'grid', gap: 4 }}>{rincianHarga}</div>
            {perDurasi ? <hr /> : null}
            {perDurasi}
            {perPaket ? <hr /> : null}
            {perPaket}
            <hr />
            <div className="detail-aksi">
              {bisaBuat ? (
                <Link className="tombol tombol-utama tombol-besar" href={ajak(alamatBuat)}>
                  {t(`detail.buat_media.${kategori}`)}
                  <Ikon nama="panah" kelas="ikon-kecil" />
                </Link>
              ) : null}
              <Link
                className={`tombol ${bisaBuat ? '' : 'tombol-utama '}tombol-besar`}
                href={ajak('/dasbor/isi-saldo')}
              >
                {t('dasbor.isi_saldo')}
                {bisaBuat ? null : <Ikon nama="panah" kelas="ikon-kecil" />}
              </Link>
              <Link className="tombol tombol-besar" href={ajak('/dasbor/kunci')}>
                <Ikon nama="kunci" kelas="ikon-kecil" />
                {t('dasbor.buat_kunci')}
              </Link>
            </div>
          </div>
          {catatan ? (
            <div className="kartu catatan-kartu">
              <Ikon nama="info" />
              <span>{catatan}</span>
            </div>
          ) : null}
          {m.requires_purchase ? (
            <div className="kartu catatan-kartu">
              <Ikon nama="perisai" />
              <span>{t('detail.khusus_isi')}</span>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

/** Tombol salin id model (teks id + ikon salin, berubah jadi "Tersalin" sesaat). */
function SalinId({ id }: { id: string }) {
  const [tersalin, salin] = useSalin();
  return (
    <button type="button" className="salin-id" title={t('model.salin_id')} onClick={() => salin(id)}>
      <span>{tersalin ? t('umum.tersalin') : id}</span>
      <Ikon nama={tersalin ? 'centang' : 'salin'} kelas="ikon-kecil" />
    </button>
  );
}
