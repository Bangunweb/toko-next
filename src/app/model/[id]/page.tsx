import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dataPublik } from '@/inti/server';
import { t } from '@/inti/teks';
import DetailModel from '@/tema/halaman/DetailModel';

// Dirender di server saat pertama dibuka lalu di-cache 60 detik (ISR), seperti halaman /model.
export const revalidate = 60;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ id: string }> };

/** id bisa berisi titik atau garis miring (dikodekan %2F di alamat). */
function bacaId(mentah: string): string {
  try {
    return decodeURIComponent(mentah);
  } catch {
    return mentah;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = bacaId((await params).id);
  const { models } = await dataPublik();
  const m = models?.find((x) => x.id === id);
  return { title: m?.name || t('meta.model') };
}

export default async function Halaman({ params }: Props) {
  const id = bacaId((await params).id);
  const { models, paket } = await dataPublik();
  // Daftar model berhasil dimuat di server tetapi id tidak ada → 404 sungguhan (bukan 200) untuk mesin pencari.
  if (models && !models.some((m) => m.id === id)) notFound();
  return <DetailModel id={id} awal={models} paketAwal={paket} />;
}
