package app.roningakuen.twa;

import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Sitenin açık/koyu temasını durum ve gezinme çubuklarına uygular (js/native.js çağırır).
 * Çubukların arkasında pencerenin zemini görünür; zemin sitenin theme-color rengine,
 * saat/pil simgeleri de koyu temada açık renge, açık temada koyu renge çevrilir.
 */
@CapacitorPlugin(name = "RGSystem")
public class RGSystemPlugin extends Plugin {

    @PluginMethod
    public void setBars(PluginCall call) {
        final boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        final String colorStr = call.getString("color", dark ? "#0E1320" : "#FFFFFF");
        int parsed;
        try {
            parsed = Color.parseColor(colorStr);
        } catch (IllegalArgumentException e) {
            parsed = dark ? 0xFF0E1320 : 0xFFFFFFFF;
        }
        final int color = parsed;
        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            View decor = window.getDecorView();
            decor.setBackgroundColor(color);
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setBackgroundColor(color);
            }
            if (Build.VERSION.SDK_INT < 35) {
                // Android 14 ve öncesi: çubuk renkleri doğrudan verilir (15+ her zaman kenardan kenara, zemin görünür)
                window.setStatusBarColor(Color.TRANSPARENT);
                window.setNavigationBarColor(Color.TRANSPARENT);
            }
            WindowInsetsControllerCompat c = WindowCompat.getInsetsController(window, decor);
            c.setAppearanceLightStatusBars(!dark);
            c.setAppearanceLightNavigationBars(!dark);
        });
        call.resolve();
    }

    /** Uygulama sürümü (web tarafı gerekirse eski sürümlere farklı davranabilsin diye). */
    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        r.put("versionName", BuildConfig.VERSION_NAME);
        r.put("versionCode", BuildConfig.VERSION_CODE);
        call.resolve(r);
    }
}
