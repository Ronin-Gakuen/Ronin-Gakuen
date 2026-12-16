package app.roningakuen.twa;

import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/**
 * Ronin Gakuen Android uygulaması (Capacitor). WebView roningakuen.app sitesini açar (capacitor.config.json → server.url),
 * böylece sitedeki her güncelleme uygulamaya da hemen gelir. Yerel taraf yalnız sitenin yapamadıklarını üstlenir:
 * Google ile giriş, AdMob reklamları, Google Play abonelikleri, durum/gezinme çubuğu renkleri, Play uygulama içi güncelleme, Play içi değerlendirme ve paylaş menüsü (RGStore) ve ana ekran widget'ları (RGWidgets).
 */
public class MainActivity extends BridgeActivity {

    // recreate() etkinliği yeniden kurar; sayaç süreç boyunca yaşasın diye static
    private static long goneWindowStart = 0;
    private static int goneCount = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RGSystemPlugin.class);
        registerPlugin(RGUpdatePlugin.class);
        registerPlugin(RGWidgetPlugin.class);
        registerPlugin(RGStorePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Belleği az (eski) telefonlarda Android, sayfayı çizen WebView sürecini kapatabilir. Bu olay kimse
        // tarafından karşılanmazsa Android uygulamanın tamamını kapatır ("uygulama durduruldu" çökmesi).
        // Karşılayıp ekranı yeniden kuruyoruz: kullanıcı çökme yerine sayfanın yeniden yüklendiğini görür.
        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                    long now = SystemClock.elapsedRealtime();
                    if (now - goneWindowStart > 60_000) { goneWindowStart = now; goneCount = 0; }
                    goneCount++;
                    Log.w("RoninGakuen", "WebView süreci kapandı (çöktü: " + (detail != null && detail.didCrash()) + ", " + goneCount + ". kez)");
                    // Ölü WebView ekrandan alınıp kapatılır; artık hiçbir çağrı ona gitmez
                    if (webView.getParent() instanceof ViewGroup) ((ViewGroup) webView.getParent()).removeView(webView);
                    webView.destroy();
                    if (isFinishing()) return true;
                    if (goneCount >= 3) {
                        // Bir dakikada üçüncü kez: sonsuz yeniden açılma yerine nedenini söyleyip kapat
                        Toast.makeText(MainActivity.this, getString(R.string.rg_low_memory), Toast.LENGTH_LONG).show();
                        finish();
                    } else {
                        recreate();
                    }
                    return true;
                }
            });
        }
    }
}
