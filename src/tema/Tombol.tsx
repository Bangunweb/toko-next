// Tombol dengan status sibuk (pemutar). MILIK ANDA.
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Varian = 'utama' | 'biasa' | 'hantu' | 'bahaya';

export function Tombol({
  varian = 'biasa',
  besar,
  kecil,
  penuh,
  sibuk,
  children,
  className,
  ...sisa
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  varian?: Varian;
  besar?: boolean;
  kecil?: boolean;
  penuh?: boolean;
  sibuk?: boolean;
  children: ReactNode;
}) {
  const kelas = [
    'tombol',
    varian !== 'biasa' && `tombol-${varian}`,
    besar && 'tombol-besar',
    kecil && 'tombol-kecil',
    penuh && 'tombol-penuh',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" {...sisa} className={kelas} disabled={sisa.disabled || sibuk} aria-busy={sibuk || undefined}>
      {sibuk ? <span className="putar" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
