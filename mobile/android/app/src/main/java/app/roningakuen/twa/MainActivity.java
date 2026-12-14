package app.roningakuen.twa;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/**
 * Ronin Gakuen Android uygulaması (Capacitor). WebView roningakuen.app sitesini açar (capacitor.config.json → server.url),
 * böylece sitedeki her güncelleme uygulamaya da hemen gelir. Yerel taraf yalnız sitenin yapamadıklarını üstlenir:
 * Google ile giriş, AdMob reklamları, Google Play abonelikleri ve durum/gezinme çubuğu renkleri.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RGSystemPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
