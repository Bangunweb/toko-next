// INTI — jangan diedit. Alur pembayaran: buat pesanan → tagihan QRIS → tunggu lunas → saldo terbaru.
import type { Customer, Order, Toko } from '@bangunweb/toko';
import { Konfigurasi } from './konfigurasi';

export interface Pilihan {
  package?: string | null;
  amount?: number | null;
  coupon?: string | null;
}

/** Buat pesanan. Harga TIDAK pernah dihitung di klien: server yang menentukan. */
export function buatPesanan(toko: Toko, p: Pilihan): Promise<Order> {
  if (p.package) return toko.orders.create({ package: p.package, coupon: p.coupon || undefined });
  return toko.orders.create({ amount: Number(p.amount) });
}

/** Pantau tagihan sampai status bukan "pending". Melempar TokoError('timeout') bila batas habis. */
export async function pantauPesanan(
  toko: Toko,
  pesanan: Order,
  opsi: { signal?: AbortSignal; onUpdate?: (o: Order) => void } = {},
): Promise<{ pesanan: Order; pelanggan: Customer | null }> {
  const sisa = pesanan.expires_at ? new Date(pesanan.expires_at).getTime() - Date.now() : 0;
  const akhir = await toko.orders.waitForPayment(pesanan.id, {
    intervalMs: 4000,
    timeoutMs: Math.max(5 * 60_000, sisa + 2 * 60_000),
    signal: opsi.signal,
    onUpdate: opsi.onUpdate,
  });
  let pelanggan: Customer | null = null;
  if (akhir.status === 'paid') {
    Konfigurasi.lacak('beli', { id: akhir.id, nilai: akhir.total });
    pelanggan = await toko.me.get().catch(() => null);
  }
  return { pesanan: akhir, pelanggan };
}

/** Unduh gambar QR (data URI atau URL) sebagai berkas. */
export async function simpanQr(src: string, nama: string): Promise<void> {
  try {
    const r = await fetch(src);
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nama}.${blob.type.includes('svg') ? 'svg' : 'png'}`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {
    window.open(src, '_blank', 'noopener');
  }
}

/** Sumber gambar QR: PNG bertanda tangan, atau SVG lewat data URI (tak bisa menjalankan skrip di <img>). */
export function sumberQr(p: Order['payment']): string | null {
  if (p?.qris_png_url) return p.qris_png_url;
  if (p?.qris_svg) return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.qris_svg)}`;
  return null;
}
