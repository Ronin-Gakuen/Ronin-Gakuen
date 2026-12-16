package app.roningakuen.twa;

import android.os.Bundle;
import android.util.Log;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/**
 * Ronin Gakuen Android uygulaması (Capacitor). WebView roningakuen.app sitesini açar (capacitor.config.json → server.url),
 * böylece sitedeki her güncelleme uygulamaya da hemen gelir. Yerel taraf yalnız sitenin yapamadıklarını üstlenir:
 * Google ile giriş, AdMob reklamları, Google Play abonelikleri, durum/gezinme çubuğu renkleri, Play uygulama içi güncelleme ve ana ekran widget'ları (RGWidgets).
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RGSystemPlugin.class);
        registerPlugin(RGUpdatePlugin.class);
        registerPlugin(RGWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Belleği az (eski) telefonlarda Android, sayfayı çizen WebView sürecini kapatabilir. Bu olay kimse
        // tarafından karşılanmazsa Android uygulamanın tamamını kapatır ("uygulama durduruldu" çökmesi).
        // Karşılayıp ekranı yeniden kuruyoruz: kullanıcı çökme yerine sayfanın yeniden yüklendiğini görür.
        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                    Log.w("RoninGakuen", "WebView süreci kapandı (çöktü: " + (detail != null && detail.didCrash()) + "), ekran yeniden kuruluyor");
                    if (!isFinishing()) recreate();
                    return true;
                }
            });
        }
    }
}
