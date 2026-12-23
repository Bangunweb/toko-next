'use client';
// Layanan saya: status, data login, daya VPS, atur sandi, perpanjang, buka portal. MILIK ANDA.
import type { RenewalOption, Service, ServiceAction } from '@bangunweb/toko';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { urlAman } from '@/inti/alamat';
import { tanggal, tanggalJam } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { useLayananSaya } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { DialogPesan, lamaSewa } from '../../DialogLayanan';
import { Isian, Pesan } from '../../Isian';
import { Ikon } from '../../ikon';
import { JudulDasbor, KotakGalat, Memuat, TombolSalin } from '../../Komponen';
import { Dialog, useToast } from '../../Toast';
import { Tombol } from '../../Tombol';

const kirimPanjang = (type: Service['type'], o: RenewalOption) =>
  type === 'vps'
    ? { period: o.period }
    : type === 'gpu'
      ? { hours: o.hours }
      : type === 'domain'
        ? { years: o.years }
        : { months: o.months as 1 | 3 | 6 | 12 };

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div>
      <small>{label}</small>
      <span>{children}</span>
    </div>
  );
}

function AturSandi({ s, onTutup, onSelesai }: { s: Service; onTutup: () => void; onSelesai: () => void }) {
  const { toko } = useSesi();
  const [sandi, setSandi] = useState('');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  return (
    <Dialog label={t('layanan.sandi_judul')} onTutup={onTutup}>
      <form
        className="layanan-form"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setSibuk(true);
          setGalat('');
          try {
            await toko.services.action(s.type, s.id, 'set_password', { password: sandi });
            onSelesai();
          } catch (err) {
            setGalat(pesanGalat(err));
            setSibuk(false);
          }
        }}
      >
        <h2>{t('layanan.sandi_judul')}</h2>
        <Isian
          id="ly-sandi"
          label={t('layanan.sandi_baru')}
          bantu={t('layanan.sandi_bantu')}
          galat={galat}
          sandi
          autoComplete="new-password"
          maxLength={30}
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
        />
        <div className="dialog-aksi">
          <Tombol onClick={onTutup}>{t('umum.batal')}</Tombol>
          <Tombol type="submit" varian="utama" sibuk={sibuk}>
            {t('layanan.sandi_simpan')}
          </Tombol>
        </div>
      </form>
    </Dialog>
  );
}

function BarisSalin({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="salin-baris">
      <small>{label}</small>
      <code title={nilai}>{nilai}</code>
      <TombolSalin teks={nilai} kelas="tombol tombol-kecil" />
    </div>
  );
}

type Buka = { apa: 'panjang' | 'sandi' | 'login'; s: Service } | null;

export default function LayananSaya() {
  const { toko } = useSesi();
  const { toast, konfirmasi } = useToast();
  const { data, galat, muatUlang } = useLayananSaya();
  const [sibuk, setSibuk] = useState('');
  const [buka, setBuka] = useState<Buka>(null);

  // Ada yang sedang disiapkan → segarkan sendiri; berhenti saat tab tidak terlihat atau dialog terbuka.
  const disiapkan = !!data?.some((s) => s.status === 'provisioning');
  useEffect(() => {
    if (!disiapkan || buka) return;
    const i = setInterval(() => {
      if (!document.hidden) void muatUlang();
    }, 15_000);
    return () => clearInterval(i);
  }, [disiapkan, buka, muatUlang]);

  async function jalan(kunci: string, fn: () => Promise<void>) {
    setSibuk(kunci);
    try {
      await fn();
    } catch (e) {
      toast(pesanGalat(e), 'galat');
    }
    setSibuk('');
  }

  async function daya(s: Service, aksi: ServiceAction) {
    if (aksi !== 'start') {
      const ya = await konfirmasi({
        judul: t(`layanan.aksi_tanya.${aksi}`),
        isi: t('layanan.aksi_isi'),
        ya: t(`layanan.aksi.${aksi}`),
        bahaya: aksi === 'stop',
      });
      if (!ya) return;
    }
    await jalan(`${s.type}${s.id}${aksi}`, async () => {
      await toko.services.action(s.type, s.id, aksi);
      toast(t('layanan.aksi_ok'));
      await muatUlang();
    });
  }

  /** Ambil detail (harga perpanjang / data login) lalu buka dialognya. */
  const detail = (s: Service, apa: 'panjang' | 'login') =>
    jalan(`${s.type}${s.id}${apa}`, async () => {
      const d = await toko.services.get(s.type, s.id);
      if (apa === 'panjang' && !d.renewal_options?.length) toast(t('layanan.tak_bisa_perpanjang'), 'galat');
      else setBuka({ apa, s: d });
    });

  const judul = (
    <JudulDasbor judul={t('layanan.saya')} sub={t('layanan.saya_sub')}>
      <Link className="tombol tombol-utama" href="/layanan">
        <Ikon nama="tambah" kelas="ikon-kecil" />
        {t('layanan.tambah')}
      </Link>
    </JudulDasbor>
  );
  if (!data)
    return (
      <>
        {judul}
        {galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : <Memuat baris={4} />}
      </>
    );

  const akses = buka?.apa === 'login' ? buka.s.gpu?.access : null;
  return (
    <>
      {judul}
      {data.length ? (
        <div className="layanan-daftar">
          {data.map((s) => {
            const k = `${s.type}${s.id}`;
            const url = urlAman(s.hosting?.url);
            return (
              <article key={k} className="kartu layanan-kartu" data-layanan={`${s.type}-${s.id}`}>
                <div className="layanan-kartu-atas">
                  <div>
                    <small className="redup">{t(`layanan.jenis.${s.type}`)}</small>
                    <h2>{s.name}</h2>
                  </div>
                  <span className={`status status-${s.status}`}>{t(`layanan.status.${s.status}`)}</span>
                </div>
                <div className="layanan-lihat">
                  {s.vps ? (
                    <>
                      <Info label="IP">{s.vps.ip}</Info>
                      <Info label={t('layanan.lokasi')}>{s.vps.location_name}</Info>
                      <Info label={t('layanan.kol_paket')}>
                        {s.vps.cpu ? `${s.vps.cpu} vCPU · ${s.vps.ram} · ${s.vps.disk_gb} GB` : null}
                      </Info>
                      <Info label="Login">{s.vps.ip ? `ssh ${s.vps.username}@${s.vps.ip}` : null}</Info>
                    </>
                  ) : null}
                  {url ? (
                    <Info label={t('layanan.nama_hosting')}>
                      <a href={url} target="_blank" rel="noopener">
                        {s.hosting?.host}
                      </a>
                    </Info>
                  ) : null}
                  <Info label="VRAM">{s.gpu ? `${s.gpu.vram_gb} GB` : null}</Info>
                  <Info label={t('layanan.berlaku')}>
                    {s.expires_at ? (s.type === 'gpu' ? tanggalJam(s.expires_at) : tanggal(s.expires_at)) : null}
                  </Info>
                </div>
                {s.vps?.password_set === false && s.actions.includes('set_password') ? (
                  <Pesan jenis="peringatan">{t('layanan.sandi_dulu')}</Pesan>
                ) : null}
                <div className="layanan-aksi">
                  {!toko.isDemo && !['pending', 'provisioning', 'failed', 'ended'].includes(s.status) ? (
                    <Tombol
                      kecil
                      varian="utama"
                      sibuk={sibuk === `${k}kelola`}
                      onClick={() =>
                        jalan(`${k}kelola`, async () => {
                          window.location.assign(await toko.services.portalLink({ type: s.type, id: s.id }));
                        })
                      }
                    >
                      {t('layanan.kelola')}
                    </Tombol>
                  ) : null}
                  {s.renewable ? (
                    <Tombol kecil sibuk={sibuk === `${k}panjang`} onClick={() => detail(s, 'panjang')}>
                      {t('layanan.perpanjang')}
                    </Tombol>
                  ) : null}
                  {s.type === 'gpu' && s.status === 'active' ? (
                    <Tombol kecil sibuk={sibuk === `${k}login`} onClick={() => detail(s, 'login')}>
                      {t('layanan.data_login')}
                    </Tombol>
                  ) : null}
                  {s.actions.map((a) => (
                    <Tombol
                      key={a}
                      kecil
                      sibuk={sibuk === `${k}${a}`}
                      onClick={() => (a === 'set_password' ? setBuka({ apa: 'sandi', s }) : daya(s, a))}
                    >
                      {t(`layanan.aksi.${a}`)}
                    </Tombol>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="kartu kosong">
          <Ikon nama="lapis" />
          <strong>{t('layanan.saya_kosong')}</strong>
          <Link className="tombol tombol-utama" href="/layanan">
            {t('layanan.lihat')}
          </Link>
        </div>
      )}
      {buka?.apa === 'panjang' ? (
        <DialogPesan
          judul={t('layanan.perpanjang_judul', { nama: buka.s.name })}
          pilihan={(buka.s.renewal_options || []).map((o) => ({
            label: lamaSewa(o),
            harga: o,
            kirim: kirimPanjang(buka.s.type, o),
          }))}
          ambil={() => ({ type: buka.s.type, service_id: buka.s.id })}
          onTutup={() => setBuka(null)}
        />
      ) : null}
      {buka?.apa === 'sandi' ? (
        <AturSandi
          s={buka.s}
          onTutup={() => setBuka(null)}
          onSelesai={() => {
            setBuka(null);
            toast(t('layanan.aksi_ok'));
            void muatUlang();
          }}
        />
      ) : null}
      {akses ? (
        <Dialog label={t('layanan.data_login')} onTutup={() => setBuka(null)}>
          <div className="layanan-form">
            <h2>{t('layanan.data_login')}</h2>
            <BarisSalin label="SSH" nilai={`ssh ${akses.username}@${akses.host} -p ${akses.port}`} />
            {akses.password ? <BarisSalin label={t('masuk.sandi')} nilai={akses.password} /> : null}
            {urlAman(akses.web_url) ? (
              <a href={urlAman(akses.web_url) || '#'} target="_blank" rel="noopener">
                {akses.web_url}
              </a>
            ) : null}
            <div className="dialog-aksi">
              <Tombol onClick={() => setBuka(null)}>{t('umum.tutup')}</Tombol>
            </div>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
