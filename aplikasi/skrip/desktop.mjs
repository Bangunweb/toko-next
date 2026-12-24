// Buat pemasang desktop untuk sistem yang sedang dipakai ke folder hasil/.   npm run desktop
//   --coba       jalankan aplikasinya tanpa membuat pemasang
//   --siap       hanya siapkan proyek (kerja/desktop)
//   --universal  macOS: satu berkas untuk Apple Silicon dan Intel
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { ikonKotak, siapkanIkon } from './ikon.mjs';
import { APLIKASI, bacaKonfigurasi, berkas, HASIL, isikan, jalankanAlat, KERJA, siapkanIsi, utama } from './umum.mjs';

const TARGET = { win32: ['nsis'], darwin: ['app', 'dmg'], linux: ['deb', 'appimage'] }[process.platform] || ['deb'];
const SISTEM = { win32: 'windows', darwin: 'macos' }[process.platform] || 'linux';

utama(async () => {
  const k = bacaKonfigurasi();
  siapkanIsi(k);
  const dir = join(KERJA, 'desktop');
  mkdirSync(dir, { recursive: true });
  // Folder target (hasil kompilasi) dipertahankan supaya build berikutnya cepat.
  for (const f of ['src', 'icons', 'gen', 'capabilities']) rmSync(join(dir, f), { recursive: true, force: true });
  cpSync(join(APLIKASI, 'desktop'), dir, { recursive: true });
  writeFileSync(
    join(dir, 'jembatan.js'),
    isikan(readFileSync(join(APLIKASI, 'jembatan.js'), 'utf8'), k, { JENIS: 'desktop' }),
  );
  writeFileSync(
    join(dir, 'isian.json'),
    JSON.stringify({
      nama: k.nama,
      versi: k.versi,
      situs: k.situs,
      lebar: k.lebar,
      tinggi: k.tinggi,
      pembaruan: k.pembaruan,
    }),
  );
  writeFileSync(
    join(dir, 'tauri.conf.json'),
    JSON.stringify(
      {
        $schema: 'https://schema.tauri.app/config/2',
        productName: k.nama,
        mainBinaryName: k.slug,
        version: k.versi,
        identifier: k.id,
        build: { frontendDist: '../www' },
        app: { windows: [], security: { csp: null } },
        bundle: {
          active: true,
          targets: TARGET,
          publisher: k.penerbit,
          category: 'Business',
          shortDescription: k.nama,
          icon: ['icons/32x32.png', 'icons/128x128.png', 'icons/128x128@2x.png', 'icons/icon.icns', 'icons/icon.ico'],
          windows: {
            nsis: { installMode: 'currentUser', languages: ['Indonesian', 'English'] },
            webviewInstallMode: { type: 'downloadBootstrapper' },
          },
          // Tanpa sertifikat Apple: tanda tangan lokal supaya bisa dibuka di Apple Silicon.
          macOS: { signingIdentity: process.env.APPLE_SIGNING_IDENTITY || '-', minimumSystemVersion: '11.0' },
        },
      },
      null,
      2,
    ),
  );
  const ikon = await siapkanIkon(k);
  writeFileSync(join(dir, 'ikon-1024.png'), await ikonKotak(ikon, 1024));
  jalankanAlat('@tauri-apps/cli', ['icon', 'ikon-1024.png', '-o', 'icons'], {
    cwd: dir,
    stdio: ['ignore', 'ignore', 'inherit'],
  });

  if (process.argv.includes('--siap')) return console.log(`\nProyek desktop siap: ${dir}`);
  if (process.argv.includes('--coba')) return jalankanAlat('@tauri-apps/cli', ['dev', '--no-watch'], { cwd: dir });

  const universal = process.platform === 'darwin' && process.argv.includes('--universal');
  const target = join(dir, 'target', ...(universal ? ['universal-apple-darwin'] : []), 'release/bundle');
  rmSync(target, { recursive: true, force: true });
  jalankanAlat('@tauri-apps/cli', ['build', ...(universal ? ['--target', 'universal-apple-darwin'] : [])], {
    cwd: dir,
  });

  mkdirSync(HASIL, { recursive: true });
  const jadi = existsSync(target) ? berkas(target).filter((f) => /\.(exe|dmg|deb|AppImage)$/.test(f)) : [];
  for (const f of jadi) {
    const ke = join(HASIL, `${k.slug}-${k.versi}-${SISTEM}${extname(f)}`);
    copyFileSync(f, ke);
    console.log(`Selesai: aplikasi/hasil/${basename(ke)}`);
  }
});
