'use client';
// Notifikasi singkat di bawah layar + dialog konfirmasi. MILIK ANDA.
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { t } from '@/inti/teks';
import { Ikon } from './ikon';

type Jenis = 'sukses' | 'galat';
interface Item {
  id: number;
  teks: string;
  jenis: Jenis;
}
interface Tanya {
  judul: string;
  isi?: string;
  ya: string;
  bahaya?: boolean;
}

const Konteks = createContext<{
  toast: (teks: string, jenis?: Jenis) => void;
  konfirmasi: (o: Tanya) => Promise<boolean>;
} | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [daftar, setDaftar] = useState<Item[]>([]);
  const [tanya, setTanya] = useState<(Tanya & { jawab: (v: boolean) => void }) | null>(null);
  const urut = useRef(0);

  const toast = useCallback((teks: string, jenis: Jenis = 'sukses') => {
    if (!teks) return;
    const id = ++urut.current;
    setDaftar((d) => [...d, { id, teks, jenis }]);
    setTimeout(() => setDaftar((d) => d.filter((x) => x.id !== id)), jenis === 'galat' ? 6000 : 3500);
  }, []);

  const konfirmasi = useCallback((o: Tanya) => new Promise<boolean>((jawab) => setTanya({ ...o, jawab })), []);

  return (
    <Konteks.Provider value={{ toast, konfirmasi }}>
      {children}
      <div className="toast-wadah" role="status" aria-live="polite">
        {daftar.map((x) => (
          <div key={x.id} className={`toast${x.jenis === 'galat' ? ' toast-galat' : ''}`}>
            <Ikon nama={x.jenis === 'galat' ? 'peringatan' : 'centang'} kelas="ikon-kecil" />
            <span>{x.teks}</span>
          </div>
        ))}
      </div>
      {tanya ? (
        <Dialog
          label={tanya.judul}
          onTutup={() => {
            tanya.jawab(false);
            setTanya(null);
          }}
        >
          <h2>{tanya.judul}</h2>
          {tanya.isi ? <p className="redup">{tanya.isi}</p> : null}
          <div className="dialog-aksi">
            <button
              type="button"
              className="tombol"
              onClick={() => {
                tanya.jawab(false);
                setTanya(null);
              }}
            >
              {t('umum.batal')}
            </button>
            <button
              type="button"
              className={`tombol ${tanya.bahaya ? 'tombol-bahaya' : 'tombol-utama'}`}
              onClick={() => {
                tanya.jawab(true);
                setTanya(null);
              }}
            >
              {tanya.ya}
            </button>
          </div>
        </Dialog>
      ) : null}
    </Konteks.Provider>
  );
}

export function useToast() {
  const k = useContext(Konteks);
  if (!k) throw new Error('useToast() harus di dalam <ToastProvider>.');
  return k;
}

/** Dialog modal (<dialog> bawaan browser: fokus terkunci, Esc menutup kecuali `tahan`). */
export function Dialog({
  label,
  children,
  onTutup,
  tahan,
}: {
  label: string;
  children: ReactNode;
  onTutup: () => void;
  tahan?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        if (!tahan) onTutup();
      }}
    >
      <div className="dialog-isi">{children}</div>
    </dialog>
  );
}
