// Alamat tak dikenal di bawah /dasbor → 404 di dalam kerangka dasbor (lihat dasbor/not-found.tsx).
import { notFound } from 'next/navigation';

export default function Halaman() {
  notFound();
}
