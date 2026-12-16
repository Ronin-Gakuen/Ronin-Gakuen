package app.roningakuen.twa;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** "Günün kanjisi" ana ekran widget'ı: her gün öğrencinin seviyesinden bir kanji (çizim: RGWidgets.kanji). */
public class RGKanjiWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RGWidgets.update(c, m, ids, RGWidgets::kanji);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        RGWidgets.update(c, m, new int[] { id }, RGWidgets::kanji);
    }
}
