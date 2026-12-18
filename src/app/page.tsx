import { dataPublik } from '@/inti/server';
import Beranda from '@/tema/halaman/Beranda';

export const revalidate = 60;
export default async function Halaman() {
  return <Beranda awal={await dataPublik()} />;
}
