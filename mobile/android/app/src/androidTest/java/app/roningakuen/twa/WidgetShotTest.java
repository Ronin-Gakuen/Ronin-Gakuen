package app.roningakuen.twa;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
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

    private static Bitmap render(Context c, RemoteViews rv, float wDp, float hDp, float density) {
        FrameLayout parent = new FrameLayout(c);
        View v = rv.apply(c, parent);
        int w = Math.round(wDp * density), h = Math.round(hDp * density);
        v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        v.layout(0, 0, w, h);
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        return b;
    }

    /* Ana ekran ızgarası: 4 sütunlu telefon (412 dp), hücre 96 x 92 dp; n x m widget = (96n - 12) x (92m - 12) dp */
    static final float CW = 96f, CH = 92f, GAP = 12f;
    static float wOf(int n) { return CW * n - GAP; }
    static float hOf(int m) { return CH * m - GAP; }

    interface Pick { RemoteViews get(Context c, boolean wide, boolean row); }

    /** Widget'ın o boyutta seçeceği düzen (RGWidgets.forSize ile aynı kural). */
    static RemoteViews at(Context c, Pick p, int n, int m) {
        return p.get(c, wOf(n) >= RGWidgets.WIDE_DP, hOf(m) < RGWidgets.TALL_DP);
    }

    static final class Slot {
        final Pick p; final int col, rowI, n, m;
        Slot(Pick p, int col, int rowI, int n, int m) { this.p = p; this.col = col; this.rowI = rowI; this.n = n; this.m = m; }
    }

    private static void board(Context c, String name, int rows, Slot... slots) throws Exception {
        float dn = c.getResources().getDisplayMetrics().density;
        int W = Math.round(412 * dn), H = Math.round((rows * CH + 24) * dn);
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Paint bg = new Paint();
        bg.setShader(new LinearGradient(0, 0, W, H, new int[] { Color.parseColor("#3A2F5B"), Color.parseColor("#1D3B53"), Color.parseColor("#0F1422") }, null, Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, W, H, bg);
        float x0 = (412 - 4 * CW) / 2f + GAP / 2f, y0 = 12 + GAP / 2f;
        for (Slot s : slots) {
            cv.drawBitmap(render(c, at(c, s.p, s.n, s.m), wOf(s.n), hOf(s.m), dn), (x0 + s.col * CW) * dn, (y0 + s.rowI * CH) * dn, null);
        }
        save(c, name, out);
    }

    private static void save(Context c, String name, Bitmap b) throws Exception {
        File dir = new File(c.getExternalFilesDir(null), "widget-shots");
        dir.mkdirs();
        try (FileOutputStream f = new FileOutputStream(new File(dir, name + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, f);
        }
    }

    /** Widget seçicideki önizleme resmi: varsayılan boyutta tek widget, şeffaf zemin (res/drawable-nodpi/rg_wpv_*.png). */
    private static void preview(Context c, String name, Pick p, int n) throws Exception {
        float dn = c.getResources().getDisplayMetrics().density;
        save(c, "rg_wpv_" + name, render(c, at(c, p, n, 1), wOf(n), hOf(1), dn));
    }

    @Test
    public void shots() throws Exception {
        final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();
        final Exception[] err = new Exception[1];
        final Pick T = RGWidgets::today, Wd = RGWidgets::word, K = RGWidgets::kanji;
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            try {
                RGWidgets.hourForTest = 14;
                RGWidgets.save(c, data("tr", 12, true, 18, 55, false, "Ders 2.3: て formu ve rica cümleleri", 24));
                // seçici önizlemeleri: varsayılan boyutlar (Bugün 4x1, kelime ve kanji 3x1)
                preview(c, "today", T, 4);
                preview(c, "word", Wd, 3);
                preview(c, "kanji", K, 3);
                // 1) varsayılan boyutlarla bir ana ekran
                board(c, "1-ana-ekran-varsayilan", 4,
                    new Slot(T, 0, 0, 4, 1), new Slot(Wd, 0, 1, 3, 1), new Slot(K, 0, 2, 3, 1), new Slot(T, 0, 3, 2, 1), new Slot(K, 2, 3, 2, 1));
                // 2-4) her widget'ın bütün boyutları: 4x1, 2x1 + 2x2, 4x2
                board(c, "2-bugun-boyutlar", 6, new Slot(T, 0, 0, 4, 1), new Slot(T, 0, 1, 2, 1), new Slot(T, 2, 1, 2, 2), new Slot(T, 0, 3, 4, 2));
                board(c, "3-kelime-boyutlar", 6, new Slot(Wd, 0, 0, 3, 1), new Slot(Wd, 0, 1, 2, 1), new Slot(Wd, 2, 1, 2, 2), new Slot(Wd, 0, 3, 4, 2));
                board(c, "4-kanji-boyutlar", 6, new Slot(K, 0, 0, 3, 1), new Slot(K, 0, 1, 2, 1), new Slot(K, 2, 1, 2, 2), new Slot(K, 0, 3, 4, 2));
                // 5) akşam, bugün çalışılmamış: seri uyarısı
                RGWidgets.hourForTest = 20;
                RGWidgets.save(c, data("tr", 12, false, 0, 0, false, "Ders 2.3: て formu ve rica cümleleri", 31));
                board(c, "5-aksam-seri", 2, new Slot(T, 0, 0, 4, 1), new Slot(T, 0, 1, 2, 1), new Slot(Wd, 2, 1, 2, 1));
                // 6) hedef tamam
                RGWidgets.hourForTest = 21;
                RGWidgets.save(c, data("tr", 13, true, 34, 100, true, "Bugünlük bu kadar yeterli", 0));
                board(c, "6-tamam", 2, new Slot(T, 0, 0, 4, 1), new Slot(T, 0, 1, 2, 1), new Slot(K, 2, 1, 2, 1));
                // 7) İngilizce
                RGWidgets.hourForTest = 10;
                RGWidgets.save(c, data("en", 5, true, 9, 30, false, "Lesson 1.4: Katakana basics", 8));
                board(c, "7-ingilizce", 3, new Slot(T, 0, 0, 4, 1), new Slot(Wd, 0, 1, 3, 1), new Slot(K, 0, 2, 3, 1));
                // 8) henüz veri yok
                c.getSharedPreferences(RGWidgets.PREFS, Context.MODE_PRIVATE).edit().clear().commit();
                board(c, "8-veri-yok", 3, new Slot(T, 0, 0, 4, 1), new Slot(Wd, 0, 1, 3, 1), new Slot(T, 0, 2, 2, 1), new Slot(K, 2, 2, 2, 1));
            } catch (Exception e) {
                err[0] = e;
            } finally {
                RGWidgets.hourForTest = -1;
            }
        });
        if (err[0] != null) throw err[0];
    }
}
