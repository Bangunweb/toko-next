// Logo toko: gambar dari panel, atau huruf pertama nama toko. MILIK ANDA.
import type { Store } from '@bangunweb/toko';
import Link from 'next/link';
import { logoAman } from '@/inti/katalog';

export function Logo({ store }: { store: Store | null }) {
  const nama = store?.name || '';
  // Logo toko hanya https:// atau alamat relatif.
  const gambar = logoAman(store?.logo_url);
  return (
    <Link className="logo" href="/">
      {gambar ? (
        // biome-ignore lint/performance/noImgElement: logo dari server toko, ukuran kecil
        <img src={gambar} alt="" width={32} height={32} />
      ) : nama.trim() ? (
        <span className="logo-huruf" aria-hidden="true">
          {nama.trim()[0].toUpperCase()}
        </span>
      ) : null}
      <span>{nama}</span>
    </Link>
  );
}
