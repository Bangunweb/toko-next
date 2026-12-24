package __ID__;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

/** Dibuat dari aplikasi/android/MainActivity.java. Ubah lewat aplikasi.json, bukan di sini. */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(TokoPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    WebView w = getBridge() == null ? null : getBridge().getWebView();
                    if (w != null && w.canGoBack()) w.goBack();
                    else moveTaskToBack(true);
                }
            }
        );
    }
}
