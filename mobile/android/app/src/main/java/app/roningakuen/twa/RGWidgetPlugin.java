package app.roningakuen.twa;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/**
 * Site (js/widget.js) ile ana ekran widget'ları arasındaki köprü.
 * update({ data }) → veriyi saklar ve widget'ları yeniden çizer; info() → kaç widget ekli, sabitleme destekleniyor mu;
 * pin({ kind: 'today' | 'word' | 'kanji' }) → Android'in "Ana ekrana ekle" penceresini açar (Android 8+, başlatıcı destekliyorsa).
 */
@CapacitorPlugin(name = "RGWidget")
public class RGWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.length() > 64 * 1024) {
            call.reject("data");
            return;
        }
        try {
            new JSONObject(data); // yalnız geçerli JSON saklanır
        } catch (Exception e) {
            call.reject("json");
            return;
        }
        Context c = getContext();
        RGWidgets.save(c, data);
        RGWidgets.refreshAll(c);
        JSObject r = new JSObject();
        r.put("count", RGWidgets.count(c));
        call.resolve(r);
    }

    @PluginMethod
    public void info(PluginCall call) {
        Context c = getContext();
        JSObject r = new JSObject();
        r.put("count", RGWidgets.count(c));
        r.put("canPin", Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(c).isRequestPinAppWidgetSupported());
        call.resolve(r);
    }

    @PluginMethod
    public void pin(PluginCall call) {
        Context c = getContext();
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (Build.VERSION.SDK_INT < 26 || !m.isRequestPinAppWidgetSupported()) {
            JSObject r = new JSObject();
            r.put("ok", false);
            call.resolve(r);
            return;
        }
        String kind = call.getString("kind", "today");
        Class<?> cls = "word".equals(kind) ? RGWordWidget.class : "kanji".equals(kind) ? RGKanjiWidget.class : RGTodayWidget.class;
        boolean ok = m.requestPinAppWidget(new ComponentName(c, cls), null, null);
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }
}
