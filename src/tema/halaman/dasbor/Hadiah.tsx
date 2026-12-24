'use client';
// Hadiah token: event toko, check-in harian, tukar kode. MILIK ANDA.
import type { EventList, EventReward } from '@bangunweb/toko';
import { useEffect, useState } from 'react';
import { tanggal } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { useMuat } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { Isian } from '../../Isian';
import { Ikon } from '../../ikon';
import { useSaldoDasbor } from '../../KerangkaDasbor';
import { JudulDasbor, Kosong, KotakGalat, Memuat } from '../../Komponen';
import { useToast } from '../../Toast';
import { Tombol } from '../../Tombol';

export default function Hadiah() {
  const { toko } = useSesi();
  const { toast } = useToast();
  const { segarkan } = useSaldoDasbor();
  const { data, galat, muatUlang } = useMuat<EventList>(() => toko.events.list(), [toko]);
  const [kode, setKode] = useState('');
  const [galatKode, setGalatKode] = useState('');
  const [sibuk, setSibuk] = useState<number | 'kode' | null>(null);
  // Tautan /dasbor/hadiah?kode=NATAL dari toko: kode langsung terisi.
  useEffect(() => setKode((new URLSearchParams(window.location.search).get('kode') || '').slice(0, 40)), []);

  function berhasil(r: EventReward) {
    toast(t('hadiah.masuk', { nilai: r.display_value }));
    void segarkan();
    muatUlang();
  }

  return (
    <>
      <JudulDasbor judul={t('hadiah.judul')} sub={t('hadiah.sub')} />
      <form
        className="kartu kartu-isi hadiah-kode"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setGalatKode('');
          if (!kode.trim()) return setGalatKode(t('hadiah.isi_kode'));
          setSibuk('kode');
          try {
            const r = await toko.events.redeem(kode);
            setKode('');
            berhasil(r);
          } catch (x) {
            setGalatKode(pesanGalat(x));
          } finally {
            setSibuk(null);
          }
        }}
      >
        <Isian
          id="kode-hadiah"
          label={t('hadiah.kode')}
          autoComplete="off"
          maxLength={40}
          value={kode}
          galat={galatKode || undefined}
          onChange={(e) => setKode(e.target.value)}
        />
        <Tombol type="submit" varian="utama" sibuk={sibuk === 'kode'}>
          {t('hadiah.tukar')}
        </Tombol>
      </form>
      {galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : null}
      {!data && !galat ? <Memuat baris={3} /> : null}
      {data && !data.events.length ? <Kosong ikon="hadiah" judul={t('hadiah.kosong')} /> : null}
      {data?.events.map((x) => (
        <section key={x.id} className="kartu kartu-isi hadiah-kartu">
          <Ikon nama={x.type === 'daily' ? 'waktu' : 'hadiah'} />
          <div>
            <h2>{x.title}</h2>
            <p className="hadiah-nilai">{x.display_value}</p>
            <p className="redup kecil">
              {x.reason ||
                [
                  x.type === 'daily' ? t('hadiah.hari_ke', { n: x.claimed_count, maks: x.max_claims }) : '',
                  x.ends_at ? t('hadiah.sampai', { tanggal: tanggal(x.ends_at) }) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
            </p>
          </div>
          <Tombol
            varian="utama"
            disabled={!x.claimable}
            sibuk={sibuk === x.id}
            onClick={async () => {
              setSibuk(x.id);
              try {
                berhasil(await toko.events.claim(x.id));
              } catch (e) {
                toast(pesanGalat(e), 'galat');
              } finally {
                setSibuk(null);
              }
            }}
          >
            {x.done
              ? t('hadiah.sudah')
              : x.claimed_today
                ? t('hadiah.besok')
                : t(x.type === 'daily' ? 'hadiah.checkin' : 'hadiah.ambil')}
          </Tombol>
        </section>
      ))}
      {data?.history.length ? (
        <section className="kartu">
          <div className="kartu-kepala">
            <h2>{t('hadiah.riwayat')}</h2>
          </div>
          <div className="rincian">
            {data.history.map((x) => (
              <div key={`${x.title}${x.claimed_at}`} className="baris">
                <span>{`${x.title} · ${tanggal(x.claimed_at)}`}</span>
                <strong>{x.display_value}</strong>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
