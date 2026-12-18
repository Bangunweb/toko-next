'use client';
// Pemakaian 7/30/90 hari: ringkasan, grafik per hari, tabel per model. MILIK ANDA.
import { useState } from 'react';
import { angka } from '@/inti/format';
import { usePemakaian } from '@/inti/hooks';
import { t } from '@/inti/teks';
import { GrafikBatang, JudulDasbor, Kosong, KotakGalat, Memuat } from '../../Komponen';

const PILIHAN = [7, 30, 90];

export default function Pemakaian() {
  const [hari, setHari] = useState(7);
  const { data: u, galat, memuat, muatUlang } = usePemakaian(hari);
  const model = [...(u?.by_model || [])].sort((a, b) => (b.tokens || 0) - (a.tokens || 0));
  return (
    <>
      <JudulDasbor judul={t('pemakaian.judul')} sub={t('pemakaian.sub')}>
        <fieldset className="filter">
          <legend className="sr-only">{t('pemakaian.judul')}</legend>
          {PILIHAN.map((n) => (
            <button key={n} type="button" aria-pressed={n === hari} onClick={() => setHari(n)}>
              {t('pemakaian.hari', { n })}
            </button>
          ))}
        </fieldset>
      </JudulDasbor>
      {galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : null}
      {memuat && !u ? <Memuat baris={4} /> : null}
      {u ? (
        <>
          <div className="kartu statistik">
            <div>
              <span>{t('pemakaian.total_token')}</span>
              <strong>{angka(u.tokens)}</strong>
            </div>
            <div>
              <span>{t('pemakaian.permintaan')}</span>
              <strong>{angka(u.requests)}</strong>
            </div>
            <div>
              <span>{t('pemakaian.biaya')}</span>
              <strong>{u.display || '-'}</strong>
            </div>
          </div>
          <section className="kartu">
            <div className="kartu-kepala">
              <h2>{t('pemakaian.per_hari')}</h2>
            </div>
            <div className="kartu-isi">
              <GrafikBatang perHari={u.by_day} label={t('pemakaian.per_hari')} />
            </div>
          </section>
          <section className="kartu">
            <div className="kartu-kepala">
              <h2>{t('pemakaian.per_model')}</h2>
            </div>
            {model.length ? (
              <div className="tabel-bungkus">
                <table className="tabel tabel-hp">
                  <thead>
                    <tr>
                      <th scope="col">{t('pemakaian.kol_model')}</th>
                      <th scope="col" className="kanan">
                        {t('pemakaian.kol_permintaan')}
                      </th>
                      <th scope="col" className="kanan">
                        {t('pemakaian.kol_token')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.map((m) => (
                      <tr key={m.model}>
                        <td>
                          <span className="mono">{m.model || '-'}</span>
                        </td>
                        <td className="kanan" data-label={t('pemakaian.kol_permintaan')}>
                          {angka(m.requests || 0)}
                        </td>
                        <td className="kanan" data-label={t('pemakaian.kol_token')}>
                          {angka(m.tokens || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Kosong ikon="grafik" isi={t('pemakaian.kosong')} />
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
