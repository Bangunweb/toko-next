package __ID__;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Bagian native aplikasi toko. Tidak perlu diubah: semua isian ada di aplikasi.json.
 *
 * 1. Masuk Google: Google menolak masuk dari dalam aplikasi, jadi halamannya dibuka di browser HP lalu kembali ke
 *    aplikasi lewat alamat __ID__://masuk. PKCE tetap diurus SDK toko di dalam aplikasi.
 * 2. Unduhan (misalnya gambar QRIS) disimpan ke Galeri atau folder Download.
 * 3. Halaman folder (harga/, dasbor/kunci/) dan halaman "tidak ada internet".
 * 4. Pemberitahuan versi baru (tidak muncul bila aplikasi dipasang dari Play Store).
 */
@CapacitorPlugin(name = "TokoAplikasi")
public class TokoPlugin extends Plugin {

    private static final String HOST_MASUK = "masuk";
    private static final long MAKS_UNDUH = 20L * 1024 * 1024;

    /** Alamat halaman masuk yang menunggu jawaban Google; null = tidak sedang masuk Google. */
    private String kembaliGoogle = null;
    private boolean sudahCekVersi = false;

    @Override
    public void load() {
        Bridge b = getBridge();
        if (savedInstanceState() != null) kembaliGoogle = savedInstanceState();
        b.setWebViewClient(new Klien(b));
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(b.getWebView(), bacaAset("jembatan.js"), Collections.singleton(asal()));
        }
    }

    /** Proses aplikasi bisa dimatikan Android selama pengguna di browser: alamat kembali disimpan. */
    private String savedInstanceState() {
        return getContext().getSharedPreferences("toko", Activity.MODE_PRIVATE).getString("google", null);
    }

    private void ingatGoogle(String alamat) {
        kembaliGoogle = alamat;
        getContext().getSharedPreferences("toko", Activity.MODE_PRIVATE).edit().putString("google", alamat).apply();
    }

    /** Asal halaman aplikasi: https://localhost (isi bawaan) atau alamat website. */
    private String asal() {
        Uri u = Uri.parse(getBridge().getAppUrl());
        return u.getScheme() + "://" + u.getEncodedAuthority();
    }

    private String bacaAset(String nama) {
        try (InputStream in = getContext().getAssets().open(nama)) {
            return new String(bacaSemua(in, MAKS_UNDUH), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return "";
        }
    }

    private static byte[] bacaSemua(InputStream in, long maks) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) {
            o.write(b, 0, n);
            if (o.size() > maks) throw new IOException("terlalu besar");
        }
        return o.toByteArray();
    }

    // ───────────────────────── masuk Google

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (!"https".equals(url.getScheme()) || !"/toko/v1/auth/google".equals(url.getPath())) return null;
        String kembali = url.getQueryParameter("return_to");
        if (kembali == null || !kembali.startsWith(asal() + "/")) return null;
        Uri.Builder baru = url.buildUpon().clearQuery();
        for (String k : url.getQueryParameterNames()) {
            baru.appendQueryParameter(k, "return_to".equals(k) ? "__ID__://" + HOST_MASUK : url.getQueryParameter(k));
        }
        ingatGoogle(kembali);
        bukaLuar(baru.build());
        return true;
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        Uri u = intent.getData();
        if (u == null || !"__ID__".equals(u.getScheme()) || !HOST_MASUK.equals(u.getHost())) return;
        intent.setData(null);
        String tujuan = kembaliGoogle;
        if (tujuan == null) return; // tidak sedang masuk Google: abaikan tautan dari aplikasi lain
        ingatGoogle(null);
        Uri.Builder b = Uri.parse(tujuan).buildUpon();
        for (String k : new String[] { "code", "state", "error" }) {
            String v = u.getQueryParameter(k);
            if (v != null) b.appendQueryParameter(k, v);
        }
        String alamat = b.build().toString();
        getBridge().executeOnMainThread(() -> getBridge().getWebView().loadUrl(alamat));
    }

    @Override
    protected void handleOnResume() {
        // Kembali dari browser tanpa jawaban Google (dibatalkan): muat ulang supaya tombol tidak terus berputar.
        if (kembaliGoogle != null) {
            String tunggu = kembaliGoogle;
            new Handler(Looper.getMainLooper()).postDelayed(
                () -> {
                    if (tunggu.equals(kembaliGoogle)) getBridge().getWebView().reload();
                },
                1500
            );
        }
        if (!sudahCekVersi) {
            sudahCekVersi = true;
            new Thread(this::cekVersi).start();
        }
    }

    private void bukaLuar(Uri u) {
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            pesan("Tidak ada aplikasi browser di perangkat ini.");
        }
    }

    // ───────────────────────── simpan berkas

    /** { data: base64, nama: "qris-12.png", jenis: "image/png" } */
    @PluginMethod
    public void simpan(PluginCall call) {
        String data = call.getString("data", "");
        String nama = call.getString("nama", "berkas").replaceAll("[^A-Za-z0-9._ -]", "_");
        String jenis = call.getString("jenis", "application/octet-stream");
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            // Android 8–9: menulis ke Galeri butuh izin penyimpanan. Serahkan ke halaman (cadangan: tangkapan layar).
            pesan("Android versi ini belum bisa menyimpan otomatis. Gunakan tangkapan layar.");
            call.reject("tidak_didukung");
            return;
        }
        boolean gambar = jenis.equals("image/png") || jenis.equals("image/jpeg") || jenis.equals("image/webp");
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, nama);
        v.put(MediaStore.MediaColumns.MIME_TYPE, jenis);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, gambar ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS);
        Uri koleksi = gambar ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
        Uri u = null;
        try {
            byte[] isi = Base64.decode(data, Base64.DEFAULT);
            u = getContext().getContentResolver().insert(koleksi, v);
            if (u == null) throw new IOException("tidak bisa membuat berkas");
            try (OutputStream o = getContext().getContentResolver().openOutputStream(u)) {
                o.write(isi);
            }
            pesan(gambar ? "Tersimpan di Galeri" : "Tersimpan di folder Download");
            call.resolve();
        } catch (Exception e) {
            if (u != null) getContext().getContentResolver().delete(u, null, null);
            pesan("Gagal menyimpan berkas");
            call.reject("gagal", e);
        }
    }

    private void pesan(String t) {
        getBridge().executeOnMainThread(() -> Toast.makeText(getContext(), t, Toast.LENGTH_LONG).show());
    }

    // ───────────────────────── versi baru

    private void cekVersi() {
        try {
            String alamat = getConfig().getString("pembaruan", "");
            if (alamat.isEmpty() || dariPlayStore()) return;
            HttpURLConnection c = (HttpURLConnection) new URL(alamat).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(8000);
            c.setRequestProperty("Accept", "application/json");
            if (c.getResponseCode() != 200) return;
            String teks;
            try (InputStream in = c.getInputStream()) {
                teks = new String(bacaSemua(in, 2 * 1024 * 1024), StandardCharsets.UTF_8);
            }
            JSONObject j = new JSONObject(teks);
            String versi;
            String unduh;
            if (j.has("tag_name")) {
                // GitHub Releases: tag app-v1.2.0 + berkas .apk
                versi = j.getString("tag_name").replaceFirst("^(app-)?v", "");
                unduh = j.optString("html_url");
                JSONArray a = j.optJSONArray("assets");
                for (int i = 0; a != null && i < a.length(); i++) {
                    if (a.getJSONObject(i).getString("name").endsWith(".apk")) {
                        unduh = a.getJSONObject(i).getString("browser_download_url");
                    }
                }
            } else {
                versi = j.optString("versi");
                unduh = j.optString("android");
            }
            if (!unduh.startsWith("https://") || !lebihBaru(versi, "__VERSI__")) return;
            Uri u = Uri.parse(unduh);
            Activity act = getActivity();
            act.runOnUiThread(() -> {
                if (act.isFinishing()) return;
                new AlertDialog.Builder(act)
                    .setTitle("Versi baru tersedia")
                    .setMessage("Versi " + versi + " sudah bisa diunduh.")
                    .setPositiveButton("Unduh", (d, w) -> bukaLuar(u))
                    .setNegativeButton("Nanti", null)
                    .show();
            });
        } catch (Exception e) {
            // tidak ada internet / alamat belum ada: coba lagi saat aplikasi dibuka berikutnya
        }
    }

    private boolean dariPlayStore() {
        try {
            String p = Build.VERSION.SDK_INT >= 30
                ? getContext().getPackageManager().getInstallSourceInfo(getContext().getPackageName()).getInstallingPackageName()
                : getContext().getPackageManager().getInstallerPackageName(getContext().getPackageName());
            return "com.android.vending".equals(p);
        } catch (Exception e) {
            return false;
        }
    }

    /** "1.10.0" lebih baru dari "1.9.3". Isi yang bukan angka = tidak lebih baru. */
    static boolean lebihBaru(String a, String b) {
        if (!a.matches("\\d{1,6}(\\.\\d{1,6}){0,3}")) return false;
        String[] x = a.split("\\.");
        String[] y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? Integer.parseInt(x[i]) : 0;
            int q = i < y.length ? Integer.parseInt(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }

    // ───────────────────────── halaman

    private static final class Klien extends BridgeWebViewClient {

        private final Bridge bridge;

        Klien(Bridge b) {
            super(b);
            bridge = b;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest r) {
            Uri u = r.getUrl();
            // Isi bawaan: "harga/" → "harga/index.html" (server lokal Capacitor selalu memberi beranda untuk folder).
            if (bridge.getServerUrl() == null && "localhost".equals(u.getHost()) && u.getPath() != null && !u.getPath().startsWith("/_capacitor_")) {
                String nama = u.getLastPathSegment();
                if (u.getPath().length() > 1 && (nama == null || u.getPath().endsWith("/") || !nama.contains("."))) {
                    String folder = u.getPath().replaceAll("/+$", "");
                    String cocok = ada(folder + "/index.html") ? folder + "/index.html" : ada(folder + ".html") ? folder + ".html" : null;
                    if (cocok == null && ada("/404.html")) cocok = "/404.html";
                    if (cocok != null) return bridge.getLocalServer().shouldInterceptRequest(new Permintaan(r, u.buildUpon().path(cocok).build()));
                }
            }
            return super.shouldInterceptRequest(view, r);
        }

        private boolean ada(String p) {
            try (InputStream in = bridge.getContext().getAssets().open("public" + p)) {
                return true;
            } catch (IOException e) {
                return false;
            }
        }

        /** Halaman galat HTTP dari website sendiri (mis. 404) tetap ditampilkan apa adanya. */
        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest r, WebResourceResponse e) {}

        @Override
        public void onReceivedError(WebView view, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame() && bridge.getErrorUrl() != null) view.loadUrl(bridge.getErrorUrl());
        }
    }

    private static final class Permintaan implements WebResourceRequest {

        private final WebResourceRequest asli;
        private final Uri url;

        Permintaan(WebResourceRequest asli, Uri url) {
            this.asli = asli;
            this.url = url;
        }

        @Override
        public Uri getUrl() {
            return url;
        }

        @Override
        public boolean isForMainFrame() {
            return asli.isForMainFrame();
        }

        @Override
        public boolean isRedirect() {
            return asli.isRedirect();
        }

        @Override
        public boolean hasGesture() {
            return asli.hasGesture();
        }

        @Override
        public String getMethod() {
            return asli.getMethod();
        }

        @Override
        public Map<String, String> getRequestHeaders() {
            return asli.getRequestHeaders();
        }
    }
}
