'use client';
// Layanan toko: VPS, domain, hosting, GPU, AI Studio. Pesan → tagihan QRIS di situs ini. MILIK ANDA.
import type { DomainSearch, ServiceCatalog, ServiceKind, ServicePrice } from '@bangunweb/toko';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { rupiah } from '@/inti/format';
import { pesanGalat } from '@/inti/galat';
import { useLayanan, useParam } from '@/inti/hooks';
import { useSesi } from '@/inti/sesi';
import { t } from '@/inti/teks';
import { DialogPesan, lamaSewa, type PilihanSewa, Segmen } from '../DialogLayanan';
import { Isian } from '../Isian';
import { Ikon } from '../ikon';
import { KotakGalat, Memuat } from '../Komponen';
import { useToast } from '../Toast';
import { Tombol } from '../Tombol';

interface Alat {
  katalog: ServiceCatalog;
  /** Pilihan dari alamat (?pilih=…), hanya untuk pembukaan pertama. */
  awal: URLSearchParams;
  /** true = belum masuk, pengunjung diarahkan ke /masuk lalu kembali dengan pilihan ini. */
  perluMasuk: (tujuan: Record<string, string>) => boolean;
}

function Tabel({ kolom, children }: { kolom: [string, boolean?][]; children: ReactNode }) {
  return (
    <section className="kartu">
      <div className="tabel-bungkus">
        <table className="tabel tabel-hp">
          <thead>
            <tr>
              {kolom.map(([teks, kanan], i) => (
                <th key={teks || i} scope="col" className={kanan ? 'kanan' : undefined}>
                  {teks}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </section>
  );
}

function SelNama({ judul, sub, populer }: { judul: string; sub?: string; populer?: boolean }) {
  return (
    <td>
      <span className="tebal">{judul}</span>
      {populer ? (
        <span className="lencana lencana-merek" style={{ marginLeft: 8 }}>
          {t('layanan.populer')}
        </span>
      ) : null}
      <span className="tabel-sub">{sub}</span>
    </td>
  );
}

function SelHarga({ p, lama }: { p: ServicePrice; lama: string }) {
  return (
    <td className="kanan harga-sel" data-label={t('layanan.kol_harga')}>
      <div>
        <strong>{rupiah(p.price)}</strong>
        <small>{lama}</small>
      </div>
    </td>
  );
}

function SelPesan({ ada = true, habis, onKlik }: { ada?: boolean; habis?: string; onKlik: () => void }) {
  return (
    <td className="kanan">
      {ada ? (
        <Tombol varian="utama" kecil onClick={onKlik}>
          {t('layanan.pesan')}
        </Tombol>
      ) : (
        <span className="redup kecil">{habis || t('layanan.habis')}</span>
      )}
    </td>
  );
}

function Pilih({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <small>{label}</small>
      {children}
    </div>
  );
}

const kolomPaket = (): [string, boolean?][] => [[t('layanan.kol_paket')], [t('layanan.kol_harga'), true], ['', true]];
const PERIODE = ['monthly', 'quarterly', 'yearly'] as const;
type Periode = (typeof PERIODE)[number];

/* ---------- VPS ---------- */
function Vps({ katalog, awal, perluMasuk }: Alat) {
  const lok = katalog.vps?.locations || [];
  const [lokasi, setLokasi] = useState(() => lok.find((l) => l.id === awal.get('lokasi'))?.id || lok[0]?.id || '');
  const [periode, setPeriode] = useState<Periode>(() => PERIODE.find((p) => p === awal.get('periode')) || 'monthly');
  const [pilih, setPilih] = useState(awal.get('pilih') || '');
  const [nama, setNama] = useState('');
  const l = lok.find((x) => x.id === lokasi);
  const p = l?.plans.find((x) => x.plan === pilih);
  const pilihan: (PilihanSewa & { periode: string })[] = p
    ? PERIODE.filter((x) => p.prices[x] && p.prices[x].available !== false).map((x) => ({
        periode: x,
        label: t(`layanan.periode.${x}`),
        harga: p.prices[x],
        kirim: { period: x },
      }))
    : [];
  return (
    <>
      <div className="layanan-pilih">
        <Pilih label={t('layanan.lokasi')}>
          <Segmen
            opsi={lok.map((x) => [x.id, x.name])}
            aktif={lokasi}
            onPilih={setLokasi}
            label={t('layanan.lokasi')}
          />
        </Pilih>
        <Pilih label={t('layanan.lama')}>
          <Segmen
            opsi={PERIODE.map((x) => [x, t(`layanan.periode.${x}`)])}
            aktif={periode}
            onPilih={(v) => setPeriode(v as Periode)}
            label={t('layanan.lama')}
          />
        </Pilih>
      </div>
      <Tabel kolom={kolomPaket()}>
        {(l?.plans || []).map((x) => (
          <tr key={x.plan} data-paket={x.plan}>
            <SelNama
              judul={t('layanan.spek_vps', { cpu: x.cpu, ram: x.ram })}
              sub={t('layanan.spek_vps_sub', { disk: x.disk_gb, data: x.traffic || '-' })}
              populer={x.popular}
            />
            <SelHarga p={x.prices[periode]} lama={t(`layanan.periode.${periode}`)} />
            <SelPesan
              ada={x.prices[periode].available !== false}
              onKlik={() => {
                if (!perluMasuk({ jenis: 'vps', lokasi, periode, pilih: x.plan })) setPilih(x.plan);
              }}
            />
          </tr>
        ))}
      </Tabel>
      {l && p && pilihan.length ? (
        <DialogPesan
          judul={t('layanan.pesan_judul', { nama: `VPS ${l.name} ${p.cpu} vCPU / ${p.ram}` })}
          pilihan={pilihan}
          awal={Math.max(
            0,
            pilihan.findIndex((x) => x.periode === periode),
          )}
          ambil={() => ({ type: 'vps', plan: p.plan, name: nama.trim().toLowerCase() || undefined })}
          isian={['name']}
          onTutup={() => setPilih('')}
        >
          {(galat) => (
            <Isian
              id="ly-nama"
              label={t('layanan.nama_server')}
              bantu={t('layanan.nama_server_bantu')}
              galat={galat.name}
              maxLength={30}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          )}
        </DialogPesan>
      ) : null}
    </>
  );
}

/* ---------- Domain ---------- */
const PEMILIK: [string, string][] = [
  ['first_name', 'given-name'],
  ['last_name', 'family-name'],
  ['email', 'email'],
  ['phone', 'tel'],
  ['address', 'street-address'],
  ['city', 'address-level2'],
  ['state', 'address-level1'],
  ['postal_code', 'postal-code'],
];
type Hasil = DomainSearch['results'][number];

function Domain({ katalog, awal, perluMasuk }: Alat) {
  const { toko, sesi } = useSesi();
  const [q, setQ] = useState(awal.get('cari') || '');
  const [hasil, setHasil] = useState<Hasil[] | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<unknown>(null);
  const [pilih, setPilih] = useState<Hasil | null>(null);
  const [isi, setIsi] = useState<Record<string, string>>(() => {
    const [depan = '', ...sisa] = (sesi?.customer.name || '').trim().split(/\s+/);
    return { first_name: depan, last_name: sisa.join(' '), email: sesi?.customer.email || '' };
  });

  async function cari(nama: string, buka = false) {
    if (!nama.trim()) return;
    setSibuk(true);
    setGalat(null);
    setHasil(null);
    try {
      const r = await toko.services.searchDomains(nama.trim());
      setHasil(r.results);
      if (buka) setPilih(r.results.find((x) => x.domain === nama.trim().toLowerCase() && x.available) || null);
    } catch (e) {
      setGalat(e);
    }
    setSibuk(false);
  }
  // Kembali dari halaman masuk dengan nama lengkap → langsung buka formulirnya.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sekali saat halaman dibuka
  useEffect(() => {
    if (awal.get('cari')) void cari(awal.get('cari') || '', !!sesi);
  }, []);
  const galatQ = (galat as { fields?: Record<string, string> } | null)?.fields?.q;
  const populer = (katalog.domain?.tlds || []).filter((x) => x.popular);

  return (
    <>
      <form
        className="layanan-cari"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void cari(q);
        }}
      >
        <Isian
          id="ly-cari"
          label={t('layanan.cari_label')}
          placeholder={t('layanan.cari_contoh')}
          galat={galatQ}
          maxLength={70}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Tombol type="submit" varian="utama" sibuk={sibuk}>
          <Ikon nama="cari" kelas="ikon-kecil" />
          {t('layanan.cari')}
        </Tombol>
      </form>
      <div aria-live="polite">
        {sibuk ? <p className="redup">{t('layanan.mencari')}</p> : null}
        {galat && !galatQ ? <KotakGalat galat={galat} ulang={() => cari(q)} /> : null}
        {hasil ? (
          <Tabel kolom={[[t('layanan.jenis.domain')], [t('layanan.kol_daftar'), true], ['', true]]}>
            {hasil.map((x) => (
              <tr key={x.domain} data-domain={x.domain}>
                <SelNama
                  judul={x.domain}
                  sub={x.renew ? `${t('layanan.kol_perpanjang')}: ${rupiah(x.renew.price)}` : ''}
                />
                {x.available && x.register ? (
                  <SelHarga p={x.register} lama={t('layanan.lama_tahun', { n: 1 })} />
                ) : (
                  <td />
                )}
                <SelPesan
                  ada={x.available && !!x.register}
                  habis={t('layanan.terpakai')}
                  onKlik={() => {
                    if (!perluMasuk({ jenis: 'domain', cari: x.domain })) setPilih(x);
                  }}
                />
              </tr>
            ))}
          </Tabel>
        ) : null}
      </div>
      {populer.length ? (
        <div style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ fontSize: 17 }}>{t('layanan.harga_akhiran')}</h2>
          <Tabel
            kolom={[[t('layanan.jenis.domain')], [t('layanan.kol_daftar'), true], [t('layanan.kol_perpanjang'), true]]}
          >
            {populer.map((x) => (
              <tr key={x.tld}>
                <td>
                  <span className="tebal">.{x.tld}</span>
                </td>
                <td className="kanan" data-label={t('layanan.kol_daftar')}>
                  {rupiah(x.register.price)}
                </td>
                <td className="kanan" data-label={t('layanan.kol_perpanjang')}>
                  {x.renew ? rupiah(x.renew.price) : '-'}
                </td>
              </tr>
            ))}
          </Tabel>
        </div>
      ) : null}
      {pilih?.register ? (
        <DialogPesan
          judul={pilih.domain}
          pilihan={[{ label: '', harga: pilih.register, kirim: { years: 1 } }]}
          ambil={() => {
            const v = (k: string) => (isi[k] || '').trim();
            return {
              type: 'domain',
              domain: pilih.domain,
              registrant: {
                first_name: v('first_name'),
                last_name: v('last_name'),
                email: v('email'),
                phone: v('phone'),
                address: v('address'),
                city: v('city'),
                state: v('state'),
                postal_code: v('postal_code'),
                country: 'ID',
              },
            };
          }}
          isian={PEMILIK.map(([k]) => k)}
          onTutup={() => setPilih(null)}
        >
          {(g) => (
            <>
              <div>
                <strong>{t('layanan.pemilik')}</strong>
                <p className="redup kecil">{t('layanan.pemilik_isi')}</p>
              </div>
              <div className="dua">
                {PEMILIK.map(([k, auto]) => (
                  <div key={k} className={k === 'address' ? 'penuh' : undefined}>
                    <Isian
                      id={`ly-${k}`}
                      label={t(`layanan.isian.${k}`)}
                      type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
                      autoComplete={auto}
                      galat={g[k]}
                      value={isi[k] || ''}
                      onChange={(e) => setIsi((d) => ({ ...d, [k]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogPesan>
      ) : null}
    </>
  );
}

/* ---------- Hosting ---------- */
function Hosting({ katalog, awal, perluMasuk }: Alat) {
  const plans = katalog.hosting?.plans || [];
  const bulan = Object.keys(plans[0]?.prices || {});
  const [bln, setBln] = useState(() => bulan.find((b) => b === awal.get('bulan')) || bulan[0]);
  const [pilih, setPilih] = useState(awal.get('pilih') || '');
  const [nama, setNama] = useState('');
  const p = plans.find((x) => x.plan === pilih);
  return (
    <>
      <div className="layanan-pilih">
        <Pilih label={t('layanan.lama')}>
          <Segmen
            opsi={bulan.map((b) => [b, lamaSewa({ months: Number(b) })])}
            aktif={bln}
            onPilih={setBln}
            label={t('layanan.lama')}
          />
        </Pilih>
      </div>
      <Tabel kolom={kolomPaket()}>
        {plans.map((x) => (
          <tr key={x.plan} data-paket={x.plan}>
            <SelNama
              judul={x.name}
              sub={[t('layanan.disk', { disk: x.disk_gb ?? '-' }), ...(x.features || []).slice(1, 4)].join(' · ')}
              populer={x.popular}
            />
            <SelHarga p={x.prices[bln]} lama={lamaSewa({ months: Number(bln) })} />
            <SelPesan
              onKlik={() => {
                if (!perluMasuk({ jenis: 'hosting', bulan: bln, pilih: x.plan })) setPilih(x.plan);
              }}
            />
          </tr>
        ))}
      </Tabel>
      {p ? (
        <DialogPesan
          judul={t('layanan.pesan_judul', { nama: p.name })}
          pilihan={bulan.map((b) => ({
            label: lamaSewa({ months: Number(b) }),
            harga: p.prices[b],
            kirim: { months: Number(b) as 1 | 3 | 6 | 12 },
          }))}
          awal={bulan.indexOf(bln)}
          ambil={() => ({ type: 'hosting', plan: p.plan, name: nama.trim().toLowerCase() })}
          isian={['name']}
          onTutup={() => setPilih('')}
        >
          {(galat) => (
            <Isian
              id="ly-nama"
              label={t('layanan.nama_hosting')}
              bantu={t('layanan.nama_hosting_bantu')}
              galat={galat.name}
              maxLength={40}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          )}
        </DialogPesan>
      ) : null}
    </>
  );
}

/* ---------- GPU ---------- */
function Gpu({ katalog, awal, perluMasuk }: Alat) {
  const cards = katalog.gpu?.cards || [];
  const templates = katalog.gpu?.templates || [];
  const semuaJam = [...new Set(cards.flatMap((c) => Object.keys(c.prices)))].sort((a, b) => Number(a) - Number(b));
  const kunci = (c: (typeof cards)[number]) => `${c.gpu}:${c.count}`;
  const [jam, setJam] = useState(() => semuaJam.find((j) => j === awal.get('jam')) || semuaJam[0]);
  const [pilih, setPilih] = useState(awal.get('pilih') || '');
  const [templat, setTemplat] = useState('');
  const [ssh, setSsh] = useState('');
  const c = cards.find((x) => kunci(x) === pilih && x.prices[jam]);
  const cocok = templates
    .filter((x) => (x.min_vram_gb || 0) <= (c?.vram_gb || 0))
    .sort((a, b) => (a.min_vram_gb || 0) - (b.min_vram_gb || 0));
  const jamKartu = c ? semuaJam.filter((j) => c.prices[j]) : [];
  // Templat dari kartu lain bisa tidak cocok (VRAM) dengan kartu ini.
  const templatPakai = cocok.some((x) => x.template === templat) ? templat : cocok[0]?.template;
  const nama = (x: (typeof cards)[number]) => (x.count > 1 ? `${x.count}x ${x.name}` : x.name);
  return (
    <>
      <div className="layanan-pilih">
        <Pilih label={t('layanan.lama')}>
          <Segmen
            opsi={semuaJam.map((j) => [j, lamaSewa({ hours: Number(j) })])}
            aktif={jam}
            onPilih={setJam}
            label={t('layanan.lama')}
          />
        </Pilih>
      </div>
      <Tabel kolom={kolomPaket()}>
        {cards
          .filter((x) => x.prices[jam])
          .sort((a, b) => a.prices[jam].price - b.prices[jam].price)
          .map((x) => (
            <tr key={kunci(x)} data-paket={kunci(x)}>
              <SelNama
                judul={nama(x)}
                sub={t('layanan.spek_gpu_sub', { vram: x.vram_gb * x.count })}
                populer={x.popular}
              />
              <SelHarga p={x.prices[jam]} lama={lamaSewa({ hours: Number(jam) })} />
              <SelPesan
                onKlik={() => {
                  if (!perluMasuk({ jenis: 'gpu', jam, pilih: kunci(x) })) setPilih(kunci(x));
                }}
              />
            </tr>
          ))}
      </Tabel>
      {c ? (
        <DialogPesan
          judul={t('layanan.pesan_judul', { nama: nama(c) })}
          pilihan={jamKartu.map((j) => ({
            label: lamaSewa({ hours: Number(j) }),
            harga: c.prices[j],
            kirim: { hours: Number(j) },
          }))}
          awal={jamKartu.indexOf(jam)}
          ambil={() => ({
            type: 'gpu',
            gpu: c.gpu,
            count: c.count,
            template: templatPakai,
            ssh_key: ssh.trim() || undefined,
          })}
          isian={['template', 'ssh_key']}
          onTutup={() => setPilih('')}
        >
          {(galat) => (
            <>
              <div className="isian">
                <label htmlFor="ly-templat">{t('layanan.templat')}</label>
                <select
                  id="ly-templat"
                  className="input"
                  value={templatPakai}
                  onChange={(e) => setTemplat(e.target.value)}
                >
                  {cocok.map((x) => (
                    <option key={x.template} value={x.template}>
                      {x.description ? `${x.name} (${x.description})` : x.name}
                    </option>
                  ))}
                </select>
              </div>
              <Isian
                id="ly-ssh"
                label={t('layanan.kunci_ssh')}
                placeholder="ssh-ed25519 AAAA…"
                galat={galat.ssh_key}
                value={ssh}
                onChange={(e) => setSsh(e.target.value)}
              />
            </>
          )}
        </DialogPesan>
      ) : null}
    </>
  );
}

/* ---------- Studio ---------- */
function Studio({ katalog, perluMasuk }: Alat) {
  const { toko } = useSesi();
  const { toast } = useToast();
  const [sibuk, setSibuk] = useState(false);
  return (
    <>
      <div>
        <Tombol
          varian="utama"
          sibuk={sibuk}
          onClick={async () => {
            if (perluMasuk({ jenis: 'studio' })) return;
            setSibuk(true);
            try {
              window.location.assign(await toko.services.portalLink({ type: 'studio' }));
            } catch (e) {
              toast(pesanGalat(e), 'galat');
            }
            setSibuk(false);
          }}
        >
          {t('layanan.buka_studio')}
          <Ikon nama="eksternal" kelas="ikon-kecil" />
        </Tombol>
      </div>
      <Tabel kolom={[[t('layanan.jenis.studio')], [t('layanan.kol_harga'), true]]}>
        {(katalog.studio?.tools || []).map((x) => (
          <tr key={x.tool}>
            <SelNama judul={x.name} sub={x.description} />
            <td className="kanan" data-label={t('layanan.kol_harga')}>
              {x.from_price ? t('layanan.mulai', { harga: rupiah(x.from_price) }) : '-'}
            </td>
          </tr>
        ))}
      </Tabel>
    </>
  );
}

const PANEL: Record<ServiceKind, (p: Alat) => ReactNode> = {
  vps: Vps,
  domain: Domain,
  hosting: Hosting,
  gpu: Gpu,
  studio: Studio,
};

export default function Layanan() {
  const { sesi, siap } = useSesi();
  const router = useRouter();
  const { data, galat, muatUlang } = useLayanan();
  const param = useParam();
  const [pilih, setPilih] = useState<ServiceKind | null>(null);

  const jenisAda = data ? data.types.filter((j) => data[j]) : [];
  const dariAlamat = jenisAda.find((j) => j === param?.get('jenis'));
  const aktif = pilih || dariAlamat || jenisAda[0];
  const Panel = aktif ? PANEL[aktif] : null;

  return (
    <>
      <section className="judul-halaman">
        <div className="wadah">
          <div>
            <h1>{t('layanan.judul')}</h1>
            <p>{t('layanan.sub')}</p>
          </div>
        </div>
      </section>
      <div className="wadah layanan-tata">
        {galat ? <KotakGalat galat={galat} ulang={muatUlang} /> : null}
        {!galat && (!data || !param || !siap) ? <Memuat baris={5} /> : null}
        {data && !jenisAda.length ? (
          <div className="kartu kosong">
            <Ikon nama="lapis" />
            <strong>{t('layanan.kosong')}</strong>
          </div>
        ) : null}
        {data && param && siap && aktif && Panel ? (
          <>
            {/* biome-ignore lint/a11y/useSemanticElements: sama dengan tab di beranda */}
            <div className="tab" role="group" aria-label={t('layanan.judul')}>
              {jenisAda.map((j) => (
                <button
                  key={j}
                  type="button"
                  aria-pressed={j === aktif}
                  data-jenis={j}
                  onClick={() => {
                    setPilih(j);
                    window.history.replaceState(null, '', `?jenis=${j}`);
                  }}
                >
                  {t(`layanan.jenis.${j}`)}
                </button>
              ))}
            </div>
            <div className="layanan-tata" data-uji="panel-layanan">
              <p className="layanan-isi">{t(`layanan.jenis_isi.${aktif}`)}</p>
              <Panel
                key={aktif}
                katalog={data}
                // Pilihan dari alamat hanya untuk yang sudah masuk (dialog langsung terbuka), dan hanya sekali.
                awal={pilih || !sesi ? new URLSearchParams(pilih ? '' : { cari: param.get('cari') || '' }) : param}
                perluMasuk={(tujuan) => {
                  if (sesi) return false;
                  router.push(`/masuk?ke=${encodeURIComponent(`/layanan?${new URLSearchParams(tujuan)}`)}`);
                  return true;
                }}
              />
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
