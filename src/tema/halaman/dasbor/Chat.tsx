'use client';
// Chat AI: pilih model teks, jawaban streaming, berhenti, salin, hapus percakapan. MILIK ANDA.
import type { ChatMessage, Customer, Model } from '@bangunweb/toko';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { bacaLog, kirimChat, lupakanKunciChat, siapkanKunciChat, simpanLog } from '@/inti/chat';
import { dibatalkan, pesanGalat } from '@/inti/galat';
import { useMuat } from '@/inti/hooks';
import { Konfigurasi } from '@/inti/konfigurasi';
import { renderMarkdown } from '@/inti/markdown';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Ikon } from '../../ikon';
import { JudulDasbor, Kosong, KotakGalat, Memuat, TombolSalin } from '../../Komponen';

const BATAS_RIWAYAT = 20;
// src/tema/tema.ts → chat.arahan
const { arahan } = Konfigurasi.chat();

function Jawaban({ teks, mengalir }: { teks: string; mengalir?: boolean }) {
  return (
    <div className="pesan-chat pesan-chat-ai">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: renderMarkdown meng-escape semua teks lebih dulu */}
      <div className={`md${mengalir ? ' kursor' : ''}`} dangerouslySetInnerHTML={{ __html: renderMarkdown(teks) }} />
      {!mengalir ? (
        <div className="pesan-chat-meta">
          <TombolSalin teks={teks} label={t('chat.salin')} kelas="tombol tombol-hantu tombol-kecil" />
        </div>
      ) : null}
    </div>
  );
}

export default function Chat() {
  const { toko } = useSesi();
  const { data, galat, muatUlang } = useMuat<[Customer, Model[]]>(
    () => Promise.all([toko.me.get(), toko.store.models({ kind: 'text' })]),
    [toko],
  );
  const [log, setLog] = useState<ChatMessage[]>([]);
  const [model, setModel] = useState('');
  const [masukan, setMasukan] = useState('');
  const [arus, setArus] = useState<string | null>(null);
  const [galatKirim, setGalatKirim] = useState('');
  const henti = useRef<AbortController | null>(null);
  /** Percakapan dihapus selagi jawaban mengalir: jangan disimpan lagi. */
  const dihapus = useRef(false);
  const kunci = useRef<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const p = data?.[0];
  const bisa = (data?.[1] || []).filter((m) => !m.requires_purchase || p?.has_purchased);

  // Muat riwayat & model tersimpan.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sekali saat data datang
  useEffect(() => {
    if (!p) return;
    setLog(bacaLog(toko, p.id));
    const simpan = localStorage.getItem(`toko-chat-model:${toko.apiUrl}:${p.id}`);
    setModel(
      (m) =>
        m || [simpan, Konfigurasi.chat().model].find((c) => c && bisa.some((x) => x.id === c)) || bisa[0]?.id || '',
    );
  }, [p?.id]);

  // Gulir ke bawah saat ada pesan / potongan baru (bila pengguna dekat bawah).
  // biome-ignore lint/correctness/useExhaustiveDependencies: dipicu perubahan log/arus
  useEffect(() => {
    const el = logRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [log, arus]);

  useEffect(() => () => henti.current?.abort(), []);

  const kepala = <JudulDasbor judul={t('chat.judul')} sub={t('chat.sub')} />;
  if (galat)
    return (
      <>
        {kepala}
        <KotakGalat galat={galat} ulang={muatUlang} />
      </>
    );
  if (!p)
    return (
      <>
        {kepala}
        <Memuat baris={6} />
      </>
    );

  const penghalang = !p.email_verified ? 'verifikasi' : p.balance.tokens <= 0 ? 'saldo' : null;
  const sibuk = arus !== null;

  async function kirim() {
    const teks = masukan.trim();
    if (!teks || sibuk || penghalang || !p) return;
    const baru: ChatMessage[] = [...log, { role: 'user', content: teks }];
    setLog(baru);
    simpanLog(toko, p.id, baru);
    setMasukan('');
    setGalatKirim('');
    setArus('');
    const ac = new AbortController();
    henti.current = ac;
    dihapus.current = false;
    let jawab = '';
    const sekali = async () => {
      if (!kunci.current) kunci.current = await siapkanKunciChat(toko, p.id, t('chat.nama_kunci'));
      jawab = await kirimChat(toko, {
        apiKey: kunci.current,
        model,
        messages: [...(arahan ? [{ role: 'system' as const, content: arahan }] : []), ...baru.slice(-BATAS_RIWAYAT)],
        signal: ac.signal,
        onPotongan: (s) => {
          jawab = s;
          setArus(s);
        },
      });
    };
    let akhir = baru;
    try {
      try {
        await sekali();
      } catch (e) {
        // Kunci chat dicabut di tempat lain → buat ulang sekali.
        if ((e as { status?: number }).status === 401 && !ac.signal.aborted) {
          lupakanKunciChat(toko, p.id);
          kunci.current = null;
          await sekali();
        } else throw e;
      }
      akhir = [...baru, { role: 'assistant', content: jawab }];
    } catch (e) {
      if (dibatalkan(e) || ac.signal.aborted) {
        if (jawab) akhir = [...baru, { role: 'assistant', content: `${jawab}\n\n${t('chat.dihentikan')}` }];
      } else {
        setGalatKirim(pesanGalat(e));
        if (jawab) akhir = [...baru, { role: 'assistant', content: jawab }];
      }
    } finally {
      henti.current = null;
      if (dihapus.current) akhir = [];
      setLog(akhir);
      simpanLog(toko, p.id, akhir);
      setArus(null);
      areaRef.current?.focus();
    }
  }

  return (
    <>
      {kepala}
      {penghalang === 'verifikasi' ? (
        <div className="pesan pesan-peringatan" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Ikon nama="surat" kelas="ikon-kecil" />
          <span style={{ flex: 1 }}>{t('chat.perlu_verifikasi')}</span>
          <Link className="tombol tombol-kecil" href="/verifikasi">
            {t('dasbor.verifikasi_tombol')}
          </Link>
        </div>
      ) : null}
      {penghalang === 'saldo' ? (
        <div className="pesan pesan-peringatan" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Ikon nama="dompet" kelas="ikon-kecil" />
          <span style={{ flex: 1 }}>{t('chat.perlu_saldo')}</span>
          <Link className="tombol tombol-kecil tombol-utama" href="/dasbor/isi-saldo">
            {t('dasbor.isi_saldo')}
          </Link>
        </div>
      ) : null}
      <section className="kartu chat">
        <div className="chat-alat">
          <label className="label" htmlFor="pilih-model">
            {t('chat.model')}
          </label>
          <select
            id="pilih-model"
            className="input"
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              localStorage.setItem(`toko-chat-model:${toko.apiUrl}:${p.id}`, e.target.value);
            }}
          >
            {bisa.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="tombol tombol-hantu tombol-kecil"
            onClick={() => {
              dihapus.current = true;
              henti.current?.abort();
              setLog([]);
              simpanLog(toko, p.id, []);
            }}
          >
            <Ikon nama="sampah" kelas="ikon-kecil" />
            {t('chat.hapus')}
          </button>
        </div>
        <div className="chat-log" ref={logRef} aria-live="polite">
          {log.length === 0 && arus === null ? (
            <Kosong ikon="chat" judul={t('chat.kosong_judul')} isi={t('chat.kosong_isi')} />
          ) : null}
          {log.map((m, i) =>
            m.role === 'user' ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: urutan pesan tetap
              <div key={i} className="pesan-chat pesan-chat-user">
                {m.content}
              </div>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: urutan pesan tetap
              <Jawaban key={i} teks={m.content} />
            ),
          )}
          {arus !== null ? (
            arus === '' ? (
              <div className="pesan-chat pesan-chat-ai">
                <div className="md kursor">{t('chat.menyiapkan')}</div>
              </div>
            ) : (
              <Jawaban teks={arus} mengalir />
            )
          ) : null}
          {galatKirim ? (
            <div className="pesan pesan-galat" role="alert">
              <Ikon nama="peringatan" kelas="ikon-kecil" />
              <span>{galatKirim}</span>
            </div>
          ) : null}
        </div>
        <form
          className="chat-kirim"
          onSubmit={(e) => {
            e.preventDefault();
            if (sibuk) henti.current?.abort();
            else void kirim();
          }}
        >
          <textarea
            ref={areaRef}
            className="input"
            rows={1}
            placeholder={t('chat.tulis')}
            aria-label={t('chat.tulis')}
            value={masukan}
            disabled={!!penghalang || !bisa.length}
            onChange={(e) => {
              setMasukan(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(180, e.target.scrollHeight)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void kirim();
              }
            }}
          />
          <button
            type="submit"
            className={`tombol${sibuk ? '' : ' tombol-utama'}`}
            disabled={!!penghalang || !bisa.length}
          >
            <Ikon nama={sibuk ? 'berhenti' : 'kirim'} kelas="ikon-kecil" />
            <span>{sibuk ? t('chat.berhenti') : t('chat.kirim')}</span>
          </button>
        </form>
      </section>
    </>
  );
}
