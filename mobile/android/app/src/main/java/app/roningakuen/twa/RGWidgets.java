package app.roningakuen.twa;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.LocaleSpan;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Ana ekran widget'ları ("Bugün", "Günün kelimesi", "Günün kanjisi") için ortak kod.
 *
 * Veri sitenin kendisinden gelir: js/widget.js çalışma kaydedildikçe RGWidget eklentisiyle (RGWidgetPlugin) bir JSON
 * gönderir, burada SharedPreferences'a yazılır. Widget her çizimde bu JSON'u bugünün tarihine göre yorumlar: uygulama
 * birkaç gün açılmasa da gün değişince bugünün kelimesi, bugünün tekrar sayısı ve serinin durumu doğru görünür
 * (JSON 7 günlük kelime ve tekrar tahmini taşır). Sunucu ya da internet gerekmez.
 */
public final class RGWidgets {

    static final String PREFS = "rg_widget";
    static final String KEY = "data";
    static final String DEFAULT_ORIGIN = "https://roningakuen.app";

    /** Yalnız ekran görüntüsü testi için: saati sabitler (-1 = gerçek saat). */
    static int hourForTest = -1;

    private RGWidgets() {}

    /* ───────── veri ───────── */

    static JSONObject load(Context c) {
        String s = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
        if (s == null) return null;
        try {
            return new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    static void save(Context c, String json) {
        SharedPreferences.Editor e = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        e.putString(KEY, json).apply();
    }

    static boolean en(JSONObject d) {
        String lang = d != null ? d.optString("lang", "") : "";
        if (lang.isEmpty()) lang = Locale.getDefault().getLanguage();
        return !"tr".equals(lang);
    }

    static String t(boolean en, String tr, String eng) {
        return en ? eng : tr;
    }

    /** Verinin günü ile bugün arasındaki fark (0 = bugün, 1 = dün kaydedildi…); okunamazsa büyük bir sayı. */
    static long age(JSONObject d) {
        try {
            return ChronoUnit.DAYS.between(LocalDate.parse(d.optString("day")), LocalDate.now());
        } catch (Exception e) {
            return 999;
        }
    }

    /** Japonca metin Japonca yazı biçimiyle çizilsin (kanjiler Çince biçimle değil). */
    static CharSequence ja(String s) {
        SpannableString sp = new SpannableString(s == null ? "" : s);
        sp.setSpan(new LocaleSpan(Locale.JAPAN), 0, sp.length(), Spanned.SPAN_INCLUSIVE_INCLUSIVE);
        return sp;
    }

    /* ───────── uygulamayı açan dokunuş ───────── */

    static PendingIntent open(Context c, JSONObject d, String hash, int req) {
        String origin = d != null ? d.optString("origin", DEFAULT_ORIGIN) : DEFAULT_ORIGIN;
        if (!origin.startsWith("https://")) origin = DEFAULT_ORIGIN;
        if (hash == null || !hash.startsWith("#")) hash = "#today";
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(origin + "/" + hash), c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /* ───────── "Bugün" widget'ı ───────── */

    static RemoteViews today(Context c, boolean wide) {
        return today(c, wide, false);
    }

    /** row = tek satır yüksekliği (4x1 / 2x1); değilse 2 satır ve üstü. */
    static RemoteViews today(Context c, boolean wide, boolean row) {
        JSONObject d = load(c);
        boolean en = en(d);
        int layout = row ? (wide ? R.layout.rg_widget_today_row : R.layout.rg_widget_today_row_small)
            : (wide ? R.layout.rg_widget_today_wide : R.layout.rg_widget_today_small);
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        String href = "#today";
        if (d == null) {
            v.setImageViewResource(R.id.w_fox, R.drawable.rg_kitsu_happy);
            v.setTextViewText(R.id.w_streak, row ? "" : "🦊");
            v.setTextViewText(R.id.w_streak_lbl, "Ronin Gakuen");
            v.setViewVisibility(R.id.w_due, View.GONE);
            v.setTextViewText(R.id.w_title, row ? t(en, "Bugünün Japoncası hazır", "Today's Japanese is ready")
                : t(en, "Bugünün Japoncası hazır. Başlamak için dokun.", "Today's Japanese is ready. Tap to start."));
            if (row && !wide) {
                v.setTextViewText(R.id.w_streak, "Ronin");
                v.setViewVisibility(R.id.w_due, View.VISIBLE);
                v.setTextViewText(R.id.w_due, t(en, "Başlamak için dokun", "Tap to start"));
            }
            v.setProgressBar(R.id.w_bar, 100, 0, false);
            v.setTextViewText(R.id.w_sub, t(en, "Günde birkaç dakika yeter", "A few minutes a day is enough"));
            v.setTextViewText(R.id.w_btn, t(en, "Başla", "Start"));
        } else {
            long age = age(d);
            boolean fresh = age == 0;
            boolean studied = fresh && d.optBoolean("studied");
            boolean done = fresh && d.optBoolean("done");
            int streak = d.optInt("streak");
            // gün değiştiyse: dün çalışıldıysa seri sürüyor (bugün korunmalı); dün de çalışılmadıysa seri bitti
            if (!fresh && !(age == 1 && d.optBoolean("studied"))) streak = 0;
            int goal = Math.max(1, d.optInt("goal", 30));
            int min = fresh ? d.optInt("min") : 0;
            int pct = fresh ? d.optInt("pct") : 0;
            int due = dueToday(d);
            boolean evening = (hourForTest >= 0 ? hourForTest : LocalTime.now().getHour()) >= 18;
            boolean atRisk = !studied && streak > 0 && evening;

            v.setImageViewResource(R.id.w_fox, done ? R.drawable.rg_kitsu_cheer : atRisk ? R.drawable.rg_kitsu_think : R.drawable.rg_kitsu_happy);
            v.setTextViewText(R.id.w_streak, "🔥 " + streak);
            v.setTextViewText(R.id.w_streak_lbl, t(en, "gün seri", "day streak"));
            if (due > 0) {
                v.setViewVisibility(R.id.w_due, View.VISIBLE);
                v.setTextViewText(R.id.w_due, "🔁 " + due + (wide ? "" : " " + t(en, "tekrar", "due")));
            } else if (row && !wide) {
                v.setViewVisibility(R.id.w_due, View.VISIBLE);
                v.setTextViewText(R.id.w_due, t(en, "gün seri", "day streak"));
            } else {
                v.setViewVisibility(R.id.w_due, View.GONE);
            }

            String title;
            if (done) title = t(en, "Bugünlük tamam! Yarın görüşürüz.", "Done for today! See you tomorrow.");
            else if (atRisk) title = t(en, streak + " günlük serin bugün bitmesin", "Keep your " + streak + "-day streak alive");
            else if (fresh && !d.optString("next").isEmpty()) title = d.optString("next");
            else if (due > 0) title = t(en, due + " tekrar seni bekliyor", due + " reviews are waiting");
            else title = t(en, "Bugünün planı hazır", "Today's plan is ready");
            v.setTextViewText(R.id.w_title, title);
            v.setProgressBar(R.id.w_bar, 100, Math.max(0, Math.min(100, pct)), false);

            String sub = min + "/" + goal + " " + t(en, "dk", "min");
            if (wide) {
                if (atRisk) sub = t(en, "Tek bir kısa tekrar seriyi korur", "One short review keeps it");
                else if (due > 0) sub = sub + " · " + t(en, due + " tekrar hazır", due + " reviews due");
                else sub = sub + " · " + t(en, "%" + pct, pct + "%");
            }
            v.setTextViewText(R.id.w_sub, sub);
            v.setTextViewText(R.id.w_btn, done ? t(en, "Aç", "Open") : studied ? t(en, "Devam et", "Continue") : t(en, "Başla", "Start"));
            if (fresh && !done) href = d.optString("href", "#today");
        }
        v.setOnClickPendingIntent(R.id.w_root, open(c, d, href, (row ? 12 : 10) + (wide ? 1 : 0)));
        return v;
    }

    static int dueToday(JSONObject d) {
        JSONObject by = d.optJSONObject("dueBy");
        String today = LocalDate.now().toString();
        if (by != null && by.has(today)) return by.optInt(today);
        if (age(d) == 0) return d.optInt("due");
        // tahmin aralığının ötesi: son bilinen sayı (en az o kadar birikmiştir)
        int best = 0;
        if (by != null) for (java.util.Iterator<String> it = by.keys(); it.hasNext();) { String k = it.next(); if (k.compareTo(today) <= 0) best = Math.max(best, by.optInt(k)); }
        return best;
    }

    /* ───────── "Günün kelimesi" widget'ı ───────── */

    static JSONObject wordToday(JSONObject d) {
        if (d == null) return null;
        JSONArray ws = d.optJSONArray("words");
        if (ws == null || ws.length() == 0) return null;
        String today = LocalDate.now().toString();
        for (int i = 0; i < ws.length(); i++) {
            JSONObject w = ws.optJSONObject(i);
            if (w != null && today.equals(w.optString("d"))) return w;
        }
        // uygulama bir haftadan uzun açılmadıysa: listeden güne göre dön
        return ws.optJSONObject((int) (LocalDate.now().toEpochDay() % ws.length()));
    }

    static RemoteViews word(Context c, boolean wide) {
        return word(c, wide, false);
    }

    static RemoteViews word(Context c, boolean wide, boolean row) {
        JSONObject d = load(c);
        boolean en = en(d);
        int layout = row ? R.layout.rg_widget_word_row : wide ? R.layout.rg_widget_word_wide : R.layout.rg_widget_word_small;
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        JSONObject w = wordToday(d);
        String lv = d != null ? d.optString("lv", "") : "";
        v.setTextViewText(R.id.w_lbl, t(en, "GÜNÜN KELİMESİ", "WORD OF THE DAY") + (lv.isEmpty() ? "" : " · " + lv));
        String href = "#today";
        if (w == null) {
            // ilk açılıştan önce: sabit bir örnek
            v.setTextViewText(R.id.w_word, ja("勉強"));
            v.setTextViewText(R.id.w_read, ja("べんきょう"));
            v.setTextViewText(R.id.w_mean, t(en, "çalışma, ders çalışmak", "study"));
            v.setTextViewText(R.id.w_ex, ja("毎日日本語を勉強します。"));
            v.setTextViewText(R.id.w_ext, t(en, "Her gün Japonca çalışırım.", "I study Japanese every day."));
        } else {
            String word = w.optString("w"), read = w.optString("r");
            v.setTextViewText(R.id.w_word, ja(word));
            v.setTextViewText(R.id.w_read, ja(read.equals(word) ? "" : read));
            v.setViewVisibility(R.id.w_read, read.equals(word) ? View.INVISIBLE : View.VISIBLE);
            v.setTextViewText(R.id.w_mean, w.optString("m"));
            String ex = w.optString("ex");
            if (row) {
                // tek satırda örnek cümle yok
            } else if (wide && !ex.isEmpty()) {
                v.setViewVisibility(R.id.w_ex, View.VISIBLE);
                v.setViewVisibility(R.id.w_ext, View.VISIBLE);
                v.setTextViewText(R.id.w_ex, ja(ex));
                v.setTextViewText(R.id.w_ext, w.optString("et"));
            } else if (wide) {
                v.setViewVisibility(R.id.w_ex, View.GONE);
                v.setViewVisibility(R.id.w_ext, View.GONE);
            }
            href = w.optString("h", "#today");
        }
        v.setOnClickPendingIntent(R.id.w_root, open(c, d, href, (row ? 22 : 20) + (wide ? 1 : 0)));
        return v;
    }

    /* ───────── "Günün kanjisi" widget'ı ───────── */

    static JSONObject kanjiToday(JSONObject d) {
        if (d == null) return null;
        JSONArray ks = d.optJSONArray("kanji");
        if (ks == null || ks.length() == 0) return null;
        String today = LocalDate.now().toString();
        for (int i = 0; i < ks.length(); i++) {
            JSONObject k = ks.optJSONObject(i);
            if (k != null && today.equals(k.optString("d"))) return k;
        }
        return ks.optJSONObject((int) (LocalDate.now().toEpochDay() % ks.length()));
    }

    static RemoteViews kanji(Context c, boolean wide) {
        return kanji(c, wide, false);
    }

    static RemoteViews kanji(Context c, boolean wide, boolean row) {
        JSONObject d = load(c);
        boolean en = en(d);
        int layout = row ? R.layout.rg_widget_kanji_row : wide ? R.layout.rg_widget_kanji_wide : R.layout.rg_widget_kanji_small;
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        JSONObject k = kanjiToday(d);
        String lv = d != null ? d.optString("lv", "") : "";
        v.setTextViewText(R.id.w_lbl, t(en, "GÜNÜN KANJİSİ", "KANJI OF THE DAY") + (lv.isEmpty() ? "" : " · " + lv));
        String ch, mean, on, kun, w, wr, wm;
        int st;
        String href = "#today";
        if (k == null) {
            // ilk açılıştan önce: sabit bir örnek
            ch = "学"; mean = t(en, "öğrenmek, okul", "study, learning"); on = "ガク"; kun = "まな(ぶ)"; st = 8;
            w = "学生"; wr = "がくせい"; wm = t(en, "öğrenci", "student");
        } else {
            ch = k.optString("k"); mean = k.optString("m"); on = k.optString("on"); kun = k.optString("kun"); st = k.optInt("st");
            w = k.optString("w"); wr = k.optString("wr"); wm = k.optString("wm");
            href = k.optString("h", "#today");
        }
        v.setTextViewText(R.id.w_kanji, ja(ch));
        v.setTextViewText(R.id.w_mean, mean);
        v.setTextViewText(R.id.w_on, ja(on.isEmpty() ? "" : (wide || row ? "音 " : "") + on));
        v.setViewVisibility(R.id.w_on, on.isEmpty() ? View.GONE : View.VISIBLE);
        if (row) {
            v.setTextViewText(R.id.w_kun, ja(kun.isEmpty() ? "" : "訓 " + kun));
            v.setViewVisibility(R.id.w_kun, kun.isEmpty() ? View.GONE : View.VISIBLE);
        } else if (wide) {
            v.setTextViewText(R.id.w_kun, ja(kun.isEmpty() ? "" : "訓 " + kun));
            v.setViewVisibility(R.id.w_kun, kun.isEmpty() ? View.GONE : View.VISIBLE);
            v.setTextViewText(R.id.w_st, st > 0 ? st + " " + t(en, "çizgi", st == 1 ? "stroke" : "strokes") : "");
            v.setViewVisibility(R.id.w_ex, w.isEmpty() ? View.GONE : View.VISIBLE);
            v.setTextViewText(R.id.w_ex, ja(w + (wr.isEmpty() ? "" : "（" + wr + "）") + (wm.isEmpty() ? "" : " " + wm)));
        }
        v.setOnClickPendingIntent(R.id.w_root, open(c, d, href, (row ? 32 : 30) + (wide ? 1 : 0)));
        return v;
    }

    /* ───────── boyuta göre düzen ───────── */

    /** Bu genişlikten (dp) itibaren geniş düzen; altında küçük. */
    static final int WIDE_DP = 220;
    /** Bu yükseklikten (dp) itibaren iki satırlık düzen; altında tek satır (varsayılan boyut). */
    static final int TALL_DP = 100;

    interface Builder {
        RemoteViews build(Context c, boolean wide, boolean row);
    }

    static RemoteViews forSize(Context c, AppWidgetManager m, int id, Builder b) {
        if (Build.VERSION.SDK_INT >= 31) {
            // başlatıcı widget'ın o anki boyutuna sığan en büyük düzeni seçer
            Map<SizeF, RemoteViews> map = new HashMap<>();
            map.put(new SizeF(100f, 40f), b.build(c, false, true));
            map.put(new SizeF(WIDE_DP, 40f), b.build(c, true, true));
            map.put(new SizeF(100f, TALL_DP), b.build(c, false, false));
            map.put(new SizeF(WIDE_DP, TALL_DP), b.build(c, true, false));
            return new RemoteViews(map);
        }
        Bundle o = m.getAppWidgetOptions(id);
        int w = o != null ? o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250) : 250;
        int h = o != null ? o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 70) : 70;
        return b.build(c, w >= WIDE_DP, h < TALL_DP);
    }

    static void update(Context c, AppWidgetManager m, int[] ids, Builder b) {
        for (int id : ids) {
            try {
                m.updateAppWidget(id, forSize(c, m, id, b));
            } catch (Exception e) {
                // tek widget'ın hatası diğerlerini durdurmasın
            }
        }
    }

    /** Yeni veri geldiğinde ekrandaki tüm Ronin Gakuen widget'larını yeniden çiz. */
    static void refreshAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        update(c, m, m.getAppWidgetIds(new ComponentName(c, RGTodayWidget.class)), RGWidgets::today);
        update(c, m, m.getAppWidgetIds(new ComponentName(c, RGWordWidget.class)), RGWidgets::word);
        update(c, m, m.getAppWidgetIds(new ComponentName(c, RGKanjiWidget.class)), RGWidgets::kanji);
    }

    static int count(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        return m.getAppWidgetIds(new ComponentName(c, RGTodayWidget.class)).length
            + m.getAppWidgetIds(new ComponentName(c, RGWordWidget.class)).length
            + m.getAppWidgetIds(new ComponentName(c, RGKanjiWidget.class)).length;
    }
}
