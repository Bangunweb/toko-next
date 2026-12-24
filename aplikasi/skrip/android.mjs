// Buat APK (pasang langsung) + AAB (Play Store) ke folder hasil/.   npm run android
//   --buka   hanya siapkan proyek lalu buka di Android Studio
//   --siap   hanya siapkan proyek (kerja/android), tanpa build
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ikonDepan, ikonKotak, siapkanIkon } from './ikon.mjs';
import {
  APLIKASI,
  bacaKonfigurasi,
  HASIL,
  isikan,
  jalankan,
  jalankanAlat,
  KERJA,
  Salah,
  siapkanIsi,
  utama,
} from './umum.mjs';

const xml = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/(['"\\@?])/g, '\\$1');

/** Kunci tanda tangan: kunci/kunci.json (npm run kunci) atau variabel lingkungan (GitHub Actions). */
function kunciTandaTangan() {
  const f = join(APLIKASI, 'kunci', 'kunci.json');
  if (existsSync(f)) {
    const j = JSON.parse(readFileSync(f, 'utf8'));
    return { berkas: join(APLIKASI, 'kunci', j.berkas), sandi: j.sandi, alias: j.alias };
  }
  const { ANDROID_KUNCI_BASE64: b64, ANDROID_KUNCI_SANDI: sandi, ANDROID_KUNCI_ALIAS: alias } = process.env;
  if (!b64 || !sandi) return null;
  mkdirSync(KERJA, { recursive: true });
  const berkas = join(KERJA, 'kunci.p12');
  writeFileSync(berkas, Buffer.from(b64, 'base64'), { mode: 0o600 });
  return { berkas, sandi, alias: alias || 'toko' };
}

utama(async () => {
  const k = bacaKonfigurasi();
  const hanyaSiap = process.argv.includes('--siap') || process.argv.includes('--buka');
  siapkanIsi(k);
  const ikon = await siapkanIkon(k);
  const dir = join(KERJA, 'android');
  const app = join(dir, 'app');
  const main = join(app, 'src/main');
  const res = join(main, 'res');

  // Proyek Android dibuat ulang dari kerangka resmi Capacitor setiap kali, jadi selalu cocok dengan versinya.
  rmSync(dir, { recursive: true, force: true });
  writeFileSync(
    join(KERJA, 'package.json'),
    JSON.stringify({
      name: 'kerja',
      private: true,
      dependencies: { '@capacitor/android': '*', '@capacitor/core': '*' },
    }),
  );
  writeFileSync(
    join(KERJA, 'capacitor.config.json'),
    JSON.stringify(
      {
        appId: k.id,
        appName: k.nama,
        webDir: 'www',
        backgroundColor: '#ffffff',
        android: { allowMixedContent: false, webContentsDebuggingEnabled: process.env.TOKO_DEBUG === '1' },
        server: { errorPath: 'tanpa-internet.html', ...(k.situs ? { url: k.situs } : {}) },
        plugins: { TokoAplikasi: { pembaruan: k.pembaruan } },
      },
      null,
      2,
    ),
  );
  jalankanAlat('@capacitor/cli', ['add', 'android'], { cwd: KERJA, env: { ...process.env, CI: '1' } });

  // Kode native
  const paket = join(main, 'java', ...k.id.split('.'));
  for (const f of ['MainActivity.java', 'TokoPlugin.java'])
    writeFileSync(join(paket, f), isikan(readFileSync(join(APLIKASI, 'android', f), 'utf8'), k));
  writeFileSync(
    join(main, 'assets/jembatan.js'),
    isikan(readFileSync(join(APLIKASI, 'jembatan.js'), 'utf8'), k, { JENIS: 'android' }),
  );

  // Manifest: alamat kembali dari Google + orientasi. Data masuk pelanggan tidak ikut cadangan Google Drive.
  const berkasManifest = join(main, 'AndroidManifest.xml');
  let manifest = readFileSync(berkasManifest, 'utf8');
  const ganti = (dari, ke) => {
    if (!manifest.includes(dari))
      throw new Salah(`kerangka Capacitor berubah: "${dari}" tidak ada di AndroidManifest.xml.`);
    manifest = manifest.replace(dari, ke);
  };
  ganti('android:allowBackup="true"', 'android:allowBackup="false"');
  ganti(
    '</intent-filter>',
    `</intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="${k.id}" android:host="masuk" />
            </intent-filter>`,
  );
  if (k.orientasi !== 'bebas')
    ganti(
      'android:launchMode=',
      `android:screenOrientation="${k.orientasi === 'tegak' ? 'portrait' : 'landscape'}"\n            android:launchMode=`,
    );
  writeFileSync(berkasManifest, manifest);

  // Nama, warna, layar pembuka, ikon
  for (const d of readdirSync(res))
    if (/^(drawable-(land|port)-|mipmap-)/.test(d) || d === 'drawable-v24') rmSync(join(res, d), { recursive: true });
  rmSync(join(res, 'drawable/splash.png'), { force: true });
  rmSync(join(res, 'drawable/ic_launcher_background.xml'), { force: true });
  writeFileSync(
    join(res, 'values/strings.xml'),
    `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">${xml(k.nama)}</string>
    <string name="title_activity_main">${xml(k.nama)}</string>
    <string name="package_name">${k.id}</string>
    <string name="custom_url_scheme">${k.id}</string>
</resources>
`,
  );
  writeFileSync(
    join(res, 'values/ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${ikon.latar}</color>\n</resources>\n`,
  );
  writeFileSync(
    join(res, 'values/styles.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">${k.warna}</item>
        <item name="colorAccent">${k.warna}</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="AppTheme" />
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`,
  );
  const adaptif = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  mkdirSync(join(res, 'mipmap-anydpi'), { recursive: true });
  for (const n of ['ic_launcher', 'ic_launcher_round']) writeFileSync(join(res, 'mipmap-anydpi', `${n}.xml`), adaptif);
  for (const [d, x] of [
    ['mdpi', 1],
    ['hdpi', 1.5],
    ['xhdpi', 2],
    ['xxhdpi', 3],
    ['xxxhdpi', 4],
  ]) {
    mkdirSync(join(res, `mipmap-${d}`), { recursive: true });
    writeFileSync(join(res, `mipmap-${d}`, 'ic_launcher_foreground.png'), await ikonDepan(ikon, 108 * x));
  }

  // Versi + tanda tangan (sandi lewat variabel lingkungan, tidak ditulis ke proyek)
  const kunci = kunciTandaTangan();
  const gradle = join(app, 'build.gradle');
  writeFileSync(
    gradle,
    `${readFileSync(gradle, 'utf8')}
android {
    defaultConfig {
        versionCode ${k.kodeVersi}
        versionName "${k.versi}"
    }
    signingConfigs {
        toko {
            if (System.getenv("TOKO_KUNCI_BERKAS")) {
                storeFile file(System.getenv("TOKO_KUNCI_BERKAS"))
                storeType "pkcs12"
                storePassword System.getenv("TOKO_KUNCI_SANDI")
                keyAlias System.getenv("TOKO_KUNCI_ALIAS")
                keyPassword System.getenv("TOKO_KUNCI_SANDI")
            }
        }
    }
    buildTypes {
        release {
            signingConfig System.getenv("TOKO_KUNCI_BERKAS") ? signingConfigs.toko : signingConfigs.debug
        }
    }
    lint {
        checkReleaseBuilds false
    }
}
dependencies {
    implementation "androidx.webkit:webkit:$rootProject.ext.androidxWebkitVersion"
}
`,
  );

  // Android SDK
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    [
      join(homedir(), 'Android/Sdk'),
      join(homedir(), 'Library/Android/sdk'),
      join(process.env.LOCALAPPDATA || '-', 'Android/Sdk'),
    ].find((p) => existsSync(p));
  if (sdk) writeFileSync(join(dir, 'local.properties'), `sdk.dir=${sdk.replace(/\\/g, '\\\\').replace(/:/g, '\\:')}\n`);

  if (hanyaSiap) {
    console.log(`\nProyek Android siap: ${dir}`);
    if (process.argv.includes('--buka')) jalankanAlat('@capacitor/cli', ['open', 'android'], { cwd: KERJA });
    return;
  }
  if (!sdk)
    throw new Salah('Android SDK tidak ditemukan. Pasang Android Studio, atau build lewat GitHub (lihat README).');

  const env = { ...process.env };
  if (kunci)
    Object.assign(env, {
      TOKO_KUNCI_BERKAS: kunci.berkas,
      TOKO_KUNCI_SANDI: kunci.sandi,
      TOKO_KUNCI_ALIAS: kunci.alias,
    });
  else delete env.TOKO_KUNCI_BERKAS;
  const gradlew = join(dir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  if (process.platform !== 'win32') jalankan('chmod', ['+x', gradlew]);
  jalankan(gradlew, ['--no-daemon', 'assembleRelease', ...(kunci ? ['bundleRelease'] : [])], { cwd: dir, env });

  mkdirSync(HASIL, { recursive: true });
  const dasar = `${k.slug}-${k.versi}`;
  const apk = join(HASIL, `${dasar}${kunci ? '' : '-UJI'}.apk`);
  copyFileSync(join(app, 'build/outputs/apk/release/app-release.apk'), apk);
  if (kunci) copyFileSync(join(app, 'build/outputs/bundle/release/app-release.aab'), join(HASIL, `${dasar}.aab`));
  writeFileSync(join(HASIL, 'ikon-play-store-512.png'), await ikonKotak(ikon, 512, false));
  console.log(`\nSelesai: ${apk}`);
  if (!kunci)
    console.log(
      'Ini APK UJI (belum ditandatangani kunci Anda). Jangan dibagikan ke pelanggan: versi berikutnya tidak bisa menimpanya.\nBuat kunci sekali saja dengan: npm run kunci',
    );
  sambungGoogle(k);
});

function sambungGoogle(k) {
  console.log(
    `\nMasuk Google di aplikasi Android: izinkan ${k.id}://masuk di panel mitra (Saluran > Website sendiri > Alamat website yang diizinkan).`,
  );
}
