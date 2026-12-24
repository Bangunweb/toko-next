// Buat kunci tanda tangan Android SEKALI untuk selamanya.   npm run kunci [-- --github]
// --github: pasang kuncinya sebagai secret di repo GitHub ini (butuh GitHub CLI "gh" yang sudah login).
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import forge from 'node-forge';
import { APLIKASI, bacaKonfigurasi, Salah, utama } from './umum.mjs';

utama(() => {
  const k = bacaKonfigurasi();
  const dir = join(APLIKASI, 'kunci');
  const info = join(dir, 'kunci.json');
  if (existsSync(info)) console.log('Kunci sudah ada di folder kunci/. Tidak dibuat ulang.');
  else {
    const pasangan = forge.pki.rsa.generateKeyPair(3072);
    const c = forge.pki.createCertificate();
    c.publicKey = pasangan.publicKey;
    c.serialNumber = `01${randomBytes(8).toString('hex')}`;
    c.validity.notBefore = new Date();
    c.validity.notAfter = new Date(Date.now() + 30 * 365.25 * 86400e3);
    const s = [{ name: 'commonName', value: k.id }];
    c.setSubject(s);
    c.setIssuer(s);
    c.sign(pasangan.privateKey, forge.md.sha256.create());
    const sandi = randomBytes(18).toString('base64url');
    const p12 = forge.pkcs12.toPkcs12Asn1(pasangan.privateKey, [c], sandi, {
      algorithm: 'aes256',
      friendlyName: 'toko',
    });
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'kunci.p12'), Buffer.from(forge.asn1.toDer(p12).getBytes(), 'binary'), { mode: 0o600 });
    writeFileSync(info, `${JSON.stringify({ berkas: 'kunci.p12', alias: 'toko', sandi }, null, 2)}\n`, { mode: 0o600 });
    console.log('Kunci dibuat: aplikasi/kunci/kunci.p12 dan aplikasi/kunci/kunci.json');
  }
  console.log(`
PENTING: salin folder aplikasi/kunci ke tempat aman (misalnya Google Drive pribadi).
Kalau hilang, aplikasi yang sudah terpasang di HP pelanggan tidak bisa diperbarui lagi.
Jangan pernah mengunggahnya ke GitHub atau hosting.`);

  const j = JSON.parse(readFileSync(info, 'utf8'));
  const rahasia = {
    ANDROID_KUNCI_BASE64: readFileSync(join(dir, j.berkas)).toString('base64'),
    ANDROID_KUNCI_SANDI: j.sandi,
    ANDROID_KUNCI_ALIAS: j.alias,
  };
  if (process.argv.includes('--github')) {
    for (const [n, v] of Object.entries(rahasia)) {
      const r = spawnSync('gh', ['secret', 'set', n], { input: v, stdio: ['pipe', 'inherit', 'inherit'] });
      if (r.error || r.status !== 0)
        throw new Salah('secret GitHub tidak terpasang. Pastikan "gh auth login" sudah dijalankan di dalam repo ini.');
    }
    console.log('\nTiga secret terpasang di GitHub. Jalankan workflow "Aplikasi" untuk membuat APK resmi.');
  } else {
    writeFileSync(
      join(dir, 'secret-github.txt'),
      Object.entries(rahasia)
        .map(([n, v]) => `${n}\n${v}\n`)
        .join('\n'),
      { mode: 0o600 },
    );
    console.log(`
Build lewat GitHub? Isi tiga secret di repo (Settings > Secrets and variables > Actions) dari berkas
aplikasi/kunci/secret-github.txt, atau otomatis: npm run kunci -- --github`);
  }
});
