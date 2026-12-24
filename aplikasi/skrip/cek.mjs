// Periksa isian aplikasi.json dan alat yang dibutuhkan, tanpa membuat apa pun.   npm run cek
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { APLIKASI, bacaKonfigurasi, sambungan, utama } from './umum.mjs';

const ada = (p, a = ['--version']) => {
  const r = spawnSync(p, a, { encoding: 'utf8', shell: process.platform === 'win32' });
  return r.status === 0 ? `${r.stdout}${r.stderr}`.trim().split('\n')[0] : null;
};
const baris = (ok, t) => console.log(`${ok ? '[ok]    ' : '[belum] '}${t}`);

utama(() => {
  const k = bacaKonfigurasi();
  baris(true, `aplikasi.json: ${k.nama} ${k.versi} (${k.id})`);
  baris(true, k.situs ? `Isi: website ${k.situs}` : `Isi: ${k.isi}`);
  const s = sambungan();
  if (!k.situs) baris(!!s, s ? `Toko: ${s.api}` : 'Toko: config.js masih kosong (aplikasi memakai data contoh)');
  baris(
    existsSync(join(APLIKASI, 'kunci/kunci.json')) || !!process.env.ANDROID_KUNCI_BASE64,
    'Kunci Android (npm run kunci)',
  );

  console.log('\nUntuk build di komputer ini (tidak perlu bila lewat GitHub):');
  const java = ada('java', ['-version']);
  baris(Number(/version "(\d+)/.exec(java || '')?.[1]) >= 21, `Java 21+: ${java || 'tidak ada'}`);
  const sdk = [
    process.env.ANDROID_HOME,
    join(homedir(), 'Android/Sdk'),
    join(homedir(), 'Library/Android/sdk'),
    join(process.env.LOCALAPPDATA || '-', 'Android/Sdk'),
  ].find((p) => p && existsSync(p));
  baris(!!sdk, `Android SDK: ${sdk || 'tidak ada (pasang Android Studio)'}`);
  const rust = ada('cargo');
  baris(!!rust, `Rust untuk desktop: ${rust || 'tidak ada (rustup.rs)'}`);
});
