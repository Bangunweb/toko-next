'use client';
// INTI — jangan diedit. Pengambil data sederhana (tanpa pustaka): { data, galat, memuat, muatUlang, setData }.
import type {
  ApiKey,
  Customer,
  Model,
  ModelKind,
  Order,
  PackageList,
  Service,
  ServiceCatalog,
  Store,
  Usage,
} from '@bangunweb/toko';
import { type DependencyList, useCallback, useEffect, useRef, useState } from 'react';
import { useSesi } from './sesi';

export interface HasilMuat<T> {
  data: T | null;
  galat: unknown;
  memuat: boolean;
  muatUlang: () => Promise<void>;
  setData: (d: T | null) => void;
}

export function useMuat<T>(
  fn: () => Promise<T>,
  deps: DependencyList,
  opsi: { awal?: T | null; aktif?: boolean } = {},
): HasilMuat<T> {
  const [data, setData] = useState<T | null>(opsi.awal ?? null);
  const [galat, setGalat] = useState<unknown>(null);
  const [memuat, setMemuat] = useState(opsi.aktif !== false && opsi.awal == null);
  const urutan = useRef(0);
  const aktif = opsi.aktif !== false;

  const muatUlang = useCallback(async () => {
    const ke = ++urutan.current;
    setMemuat(true);
    setGalat(null);
    try {
      const d = await fn();
      if (ke === urutan.current) setData(d);
    } catch (e) {
      if (ke === urutan.current) setGalat(e);
    } finally {
      if (ke === urutan.current) setMemuat(false);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: deps diberikan pemanggil
  }, deps);

  useEffect(() => {
    if (aktif) void muatUlang();
  }, [muatUlang, aktif]);

  return { data, galat, memuat, muatUlang, setData };
}

export function useStore(awal?: Store | null) {
  const { toko } = useSesi();
  return useMuat(() => toko.store.get(), [toko], { awal });
}

export function usePaket(awal?: PackageList | null) {
  const { toko } = useSesi();
  return useMuat(() => toko.store.packages(), [toko], { awal });
}

export function useModel(kind?: ModelKind, awal?: Model[] | null) {
  const { toko } = useSesi();
  return useMuat(() => toko.store.models(kind ? { kind } : undefined), [toko, kind], { awal });
}

/** Profil + saldo terbaru pelanggan. */
export function useSaldo() {
  const { toko, sesi } = useSesi();
  return useMuat<Customer>(() => toko.me.get(), [toko, sesi?.customer.id], { aktif: !!sesi });
}

export function usePesanan(id: number | null) {
  const { toko } = useSesi();
  return useMuat<Order>(() => toko.orders.get(id as number), [toko, id], { aktif: !!id });
}

export function useKunci() {
  const { toko } = useSesi();
  return useMuat<ApiKey[]>(() => toko.keys.list(), [toko]);
}

/** Katalog layanan (VPS, domain, hosting, GPU, Studio) yang dijual toko. */
export function useLayanan() {
  const { toko } = useSesi();
  return useMuat<ServiceCatalog>(() => toko.services.catalog(), [toko]);
}

/** Layanan milik pelanggan. */
export function useLayananSaya() {
  const { toko } = useSesi();
  return useMuat<Service[]>(() => toko.services.list(), [toko]);
}

export function usePemakaian(days: number) {
  const { toko } = useSesi();
  return useMuat<Usage>(() => toko.me.usage({ days }), [toko, days]);
}

/** Query string di browser (tanpa useSearchParams agar halaman statis tidak perlu Suspense). */
export function useParam(): URLSearchParams | null {
  const [p, setP] = useState<URLSearchParams | null>(null);
  useEffect(() => setP(new URLSearchParams(window.location.search)), []);
  return p;
}
