// Kartu putih + kepala opsional. MILIK ANDA.
import type { ReactNode } from 'react';

export function Kartu({
  judul,
  aksi,
  children,
  isi = true,
  kaki,
  className,
  as: Tag = 'section',
}: {
  judul?: ReactNode;
  aksi?: ReactNode;
  children?: ReactNode;
  /** true = beri padding isi */
  isi?: boolean;
  kaki?: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'aside' | 'article';
}) {
  return (
    <Tag className={`kartu${className ? ` ${className}` : ''}`}>
      {judul ? (
        <div className="kartu-kepala">
          <h2>{judul}</h2>
          {aksi}
        </div>
      ) : null}
      {isi ? <div className="kartu-isi">{children}</div> : children}
      {kaki ? <div className="kartu-kaki">{kaki}</div> : null}
    </Tag>
  );
}
