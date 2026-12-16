package app.roningakuen.twa;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.util.DisplayMetrics;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.RemoteViews;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Ana ekran widget'larının ekran görüntüleri (emülatörde, .github/workflows/android-widget.yml).
 * Widget'ın gerçek kodu (RGWidgets.today / word → RemoteViews) örnek veriyle çizilir ve bir ana ekran zemini üzerine konur.
 * Çıktı: /sdcard/Android/data/app.roningakuen.twa/files/widget-shots/*.png
 */
@RunWith(AndroidJUnit4.class)
public class WidgetShotTest {

    private static String data(String lang, int streak, boolean studied, int min, int pct, boolean done, String next, int due) throws Exception {
        String today = LocalDate.now().toString();
        JSONObject d = new JSONObject();
        d.put("v", 1).put("day", today).put("lang", lang).put("origin", "https://roningakuen.app");
        d.put("streak", streak).put("studied", studied).put("min", min).put("goal", 30).put("pct", pct).put("done", done);
        d.put("next", next).put("href", "#today").put("due", due).put("lv", "N5");
        JSONObject by = new JSONObject();
        for (int k = 0; k < 7; k++) by.put(LocalDate.now().plusDays(k).toString(), due + k * 4);
        d.put("dueBy", by);
        JSONArray ws = new JSONArray();
        boolean tr = "tr".equals(lang);
        ws.put(new JSONObject().put("d", today).put("w", "勉強").put("r", "べんきょう")
            .put("m", tr ? "çalışma, ders çalışmak" : "study").put("ex", "毎日日本語を勉強します。")
            .put("et", tr ? "Her gün Japonca çalışırım." : "I study Japanese every day.").put("h", "#vocab"));
        d.put("words", ws);
        JSONArray ks = new JSONArray();
        ks.put(new JSONObject().put("d", today).put("k", "語").put("m", tr ? "kelime, dil, anlatmak" : "word, language, tell")
            .put("on", "ゴ").put("kun", "かた(る)・かた(らう)").put("st", 14).put("w", "日本語").put("wr", "にほんご")
            .put("wm", tr ? "Japonca" : "Japanese").put("h", "#kanji"));
        d.put("kanji", ks);
        return d.toString();
    }

    private static Bitmap render(Context c, RemoteViews rv, int wDp, int hDp, float density) {
        FrameLayout parent = new FrameLayout(c);
        View v = rv.apply(c, parent);
        int w = Math.round(wDp * density), h = Math.round(hDp * density);
        v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        v.layout(0, 0, w, h);
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        return b;
    }

    /** Bir "ana ekran": koyu degrade duvar kâğıdı üzerinde 4x2 ve 2x2 widget'lar. */
    private static void board(Context c, String name, RemoteViews wideA, RemoteViews smallA, RemoteViews smallB, RemoteViews wideB, RemoteViews wideC) throws Exception {
        DisplayMetrics dm = c.getResources().getDisplayMetrics();
        float dn = dm.density;
        int W = Math.round(392 * dn), H = Math.round(686 * dn);
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Paint bg = new Paint();
        bg.setShader(new LinearGradient(0, 0, W, H, new int[] { Color.parseColor("#3A2F5B"), Color.parseColor("#1D3B53"), Color.parseColor("#0F1422") }, null, Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, W, H, bg);
        float m = 16 * dn;
        cv.drawBitmap(render(c, wideA, 360, 150, dn), m, m, null);
        cv.drawBitmap(render(c, smallA, 172, 172, dn), m, m + 166 * dn, null);
        cv.drawBitmap(render(c, smallB, 172, 172, dn), m + 188 * dn, m + 166 * dn, null);
        cv.drawBitmap(render(c, wideB, 360, 150, dn), m, m + 354 * dn, null);
        cv.drawBitmap(render(c, wideC, 360, 150, dn), m, m + 520 * dn, null);
        File dir = new File(c.getExternalFilesDir(null), "widget-shots");
        dir.mkdirs();
        try (FileOutputStream f = new FileOutputStream(new File(dir, name + ".png"))) {
            out.compress(Bitmap.CompressFormat.PNG, 100, f);
        }
    }

    /** Widget seçicideki önizleme resmi: tek widget, şeffaf zemin (res/drawable-nodpi/rg_widget_preview_*.png). */
    private static void preview(Context c, String name, RemoteViews rv) throws Exception {
        float dn = c.getResources().getDisplayMetrics().density;
        Bitmap b = render(c, rv, 300, 150, dn);
        File dir = new File(c.getExternalFilesDir(null), "widget-shots");
        dir.mkdirs();
        try (FileOutputStream f = new FileOutputStream(new File(dir, "rg_widget_preview_" + name + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, f);
        }
    }

    @Test
    public void shots() throws Exception {
        final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();
        final Exception[] err = new Exception[1];
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            try {
                // 1) gündüz, çalışmaya başlamış: seri 12, görev, 18/30 dk, 24 tekrar
                RGWidgets.hourForTest = 14;
                RGWidgets.save(c, data("tr", 12, true, 18, 55, false, "Ders 2.3: て formu ve rica cümleleri", 24));
                board(c, "1-gunduz-tr", RGWidgets.today(c, true), RGWidgets.today(c, false), RGWidgets.kanji(c, false), RGWidgets.word(c, true), RGWidgets.kanji(c, true));
                // 2) akşam, bugün çalışılmamış: seri tehlikede
                RGWidgets.hourForTest = 20;
                RGWidgets.save(c, data("tr", 12, false, 0, 0, false, "Ders 2.3: て formu ve rica cümleleri", 31));
                board(c, "2-aksam-seri-tr", RGWidgets.today(c, true), RGWidgets.today(c, false), RGWidgets.kanji(c, false), RGWidgets.word(c, true), RGWidgets.kanji(c, true));
                // 3) günün hedefi tamam
                RGWidgets.hourForTest = 21;
                RGWidgets.save(c, data("tr", 13, true, 34, 100, true, "Bugünlük bu kadar yeterli 🌸", 0));
                board(c, "3-tamam-tr", RGWidgets.today(c, true), RGWidgets.today(c, false), RGWidgets.kanji(c, false), RGWidgets.word(c, true), RGWidgets.kanji(c, true));
                // 4) İngilizce arayüz
                RGWidgets.hourForTest = 10;
                RGWidgets.save(c, data("en", 5, true, 9, 30, false, "Lesson 1.4: Katakana basics", 8));
                board(c, "4-gunduz-en", RGWidgets.today(c, true), RGWidgets.today(c, false), RGWidgets.kanji(c, false), RGWidgets.word(c, true), RGWidgets.kanji(c, true));
                // seçici önizlemeleri (Türkçe örnek veriyle, gündüz)
                RGWidgets.hourForTest = 14;
                RGWidgets.save(c, data("tr", 12, true, 18, 55, false, "Ders 2.3: て formu ve rica cümleleri", 24));
                preview(c, "today", RGWidgets.today(c, true));
                preview(c, "word", RGWidgets.word(c, true));
                preview(c, "kanji", RGWidgets.kanji(c, true));
                // 5) henüz veri yok (uygulama hiç açılmadan eklenmiş)
                c.getSharedPreferences(RGWidgets.PREFS, Context.MODE_PRIVATE).edit().clear().commit();
                board(c, "5-veri-yok", RGWidgets.today(c, true), RGWidgets.today(c, false), RGWidgets.kanji(c, false), RGWidgets.word(c, true), RGWidgets.kanji(c, true));
            } catch (Exception e) {
                err[0] = e;
            } finally {
                RGWidgets.hourForTest = -1;
            }
        });
        if (err[0] != null) throw err[0];
    }
}
