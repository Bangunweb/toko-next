'use client';
// Isian form berlabel + galat + tombol tampil sandi. MILIK ANDA.
import { type InputHTMLAttributes, useId, useState } from 'react';
import { t } from '@/inti/teks';
import { Ikon } from './ikon';

export function Isian({
  label,
  bantu,
  galat,
  sandi,
  id,
  className,
  ...sisa
}: InputHTMLAttributes<HTMLInputElement> & { label: string; bantu?: string; galat?: string; sandi?: boolean }) {
  const idAuto = useId();
  const idIsian = id || idAuto;
  const [tampil, setTampil] = useState(false);
  const desc = galat ? `${idIsian}-galat` : bantu ? `${idIsian}-bantu` : undefined;
  const input = (
    <input
      {...sisa}
      id={idIsian}
      type={sandi ? (tampil ? 'text' : 'password') : sisa.type}
      className={`input${className ? ` ${className}` : ''}`}
      aria-invalid={galat ? true : undefined}
      aria-describedby={desc}
    />
  );
  return (
    <div className="isian">
      <label htmlFor={idIsian}>{label}</label>
      {sandi ? (
        <div className="isian-sandi">
          {input}
          <button
            type="button"
            aria-pressed={tampil}
            aria-label={tampil ? t('masuk.sembunyi_sandi') : t('masuk.tampil_sandi')}
            onClick={() => setTampil(!tampil)}
          >
            <Ikon nama={tampil ? 'mata_tutup' : 'mata'} kelas="ikon-kecil" />
          </button>
        </div>
      ) : (
        input
      )}
      {bantu && !galat ? (
        <div className="isian-bantu" id={`${idIsian}-bantu`}>
          {bantu}
        </div>
      ) : null}
      {galat ? (
        <div className="isian-galat" id={`${idIsian}-galat`}>
          {galat}
        </div>
      ) : null}
    </div>
  );
}

/** Kotak pesan (galat/sukses/info/peringatan). */
export function Pesan({
  jenis,
  children,
}: {
  jenis: 'galat' | 'sukses' | 'info' | 'peringatan';
  children: React.ReactNode;
}) {
  const ikon = { galat: 'peringatan', sukses: 'centang', info: 'info', peringatan: 'peringatan' } as const;
  return (
    <div className={`pesan pesan-${jenis}`} role={jenis === 'galat' ? 'alert' : undefined}>
      <Ikon nama={ikon[jenis]} kelas="ikon-kecil" />
      <span>{children}</span>
    </div>
  );
}
