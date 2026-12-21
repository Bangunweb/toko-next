'use client';
// Pemakaian 7/30/90 hari: ringkasan (biaya Rupiah bila server mengirim, permintaan, token), grafik per hari,
// tabel per model. MILIK ANDA.
import { useState } from 'react';
import { angka, ringkas, rupiah } from '@/inti/format';
import { useModel, useMuat } from '@/inti/hooks';
import { dataHarian, type ModelEtalase, type PemakaianEtalase } from '@/inti/katalog';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { GrafikHarian, LogoModel, Segmen } from '../../Etalase';
import { Ikon, type NamaIkon } from '../../ikon';
import { JudulDasbor, KotakGalat, Memuat } from '../../Komponen';

function Stat({ ikon, label, nilai, sub }: { ikon: NamaIkon; label: string; nilai: string; sub?: string }) {
  return (
    <section className="kartu stat">
      <div className="stat-label">
        <Ikon nama={ikon} />
        {label}
      </div>
      <div className="stat-angka">{nilai}</div>
      {sub ? <p className="stat-sub">{sub}</p> : null}
    </section>
  );
}

export default function Pemakaian() {
  const { toko } = useSesi();
  const [hari, setHari] = useState(30);
  const models = (useModel().data || []) as ModelEtalase[];
  const perId = new Map(models.map((m) => [m.id, m]));
  const {
    data: u,
    galat,
    memuat,
    muatUlang,
  } = useMuat<PemakaianEtalase>(async () => (await toko.me.usage({ days: hari })) as PemakaianEtalase, [toko, hari]);

  let badan = <Memuat baris={4} />;
  if (galat) badan = <KotakGalat galat={galat} ulang={muatUlang} />;
  else if (u && !memuat) {
    const { rupiah: pakaiRp, data } = dataHarian(u);
    const nilai = (x: { rupiah?: number | null; tokens?: number }) => x.rupiah ?? x.tokens ?? 0;
    const model = [...(u.by_model || [])].sort((a, b) => nilai(b) - nilai(a));
    const maks = Math.max(1, ...model.map(nilai));
    badan = (
      <div style={{ display: 'grid', gap: 20 }}>
        <div className="stat-kisi" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <Stat
            ikon="dompet"
            label={t('pemakaian.biaya')}
            nilai={typeof u.rupiah === 'number' ? rupiah(u.rupiah) : u.display || '-'}
            sub={t('pemakaian.hari', { n: hari })}
          />
          <Stat ikon="chat" label={t('pemakaian.permintaan')} nilai={angka(u.requests)} />
          <Stat
            ikon="lapis"
            label={t('pemakaian.total_token')}
            nilai={ringkas(u.tokens)}
            sub={`${angka(u.tokens)} token`}
          />
        </div>
        <section className="kartu">
          <div className="kartu-kepala">
            <h2>{t('pemakaian.per_hari')}</h2>
          </div>
          <GrafikHarian data={data} label={t('pemakaian.per_hari')} sumbu={(n) => (pakaiRp ? angka(n) : ringkas(n))} />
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
                    <th scope="col" className="kanan">
                      {t('pemakaian.kol_biaya')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {model.map((x) => {
                    const m = perId.get(x.model || '');
                    return (
                      <tr key={x.model}>
                        <td>
                          <div className="model-sel">
                            <LogoModel x={m || { id: x.model, name: x.name || x.model }} />
                            <div style={{ flex: 1 }}>
                              <strong className="tebal">{x.name || m?.name || x.model || '-'}</strong>
                              <span className="tabel-sub mono">{x.model}</span>
                              <div className="meter" style={{ marginTop: 6, maxWidth: 240 }}>
                                <span style={{ width: `${Math.max(3, (nilai(x) / maks) * 100)}%` }} />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="kanan" data-label={t('pemakaian.kol_permintaan')}>
                          {angka(x.requests || 0)}
                        </td>
                        <td className="kanan" data-label={t('pemakaian.kol_token')}>
                          {angka(x.tokens || 0)}
                        </td>
                        <td className="kanan" data-label={t('pemakaian.kol_biaya')}>
                          <strong>{typeof x.rupiah === 'number' ? rupiah(x.rupiah) : x.display || '-'}</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="kosong">
              <Ikon nama="grafik" />
              <span>{t('pemakaian.kosong')}</span>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <>
      <JudulDasbor judul={t('pemakaian.judul')} sub={t('pemakaian.sub_v2')}>
        <Segmen hari={hari} ubah={setHari} label={t('pemakaian.judul')} />
      </JudulDasbor>
      {badan}
    </>
  );
}
