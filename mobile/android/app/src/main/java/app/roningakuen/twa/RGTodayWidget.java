package app.roningakuen.twa;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** "Bugün" ana ekran widget'ı: seri, günün görevi, günlük hedef ve bekleyen tekrarlar (çizim: RGWidgets.today). */
public class RGTodayWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RGWidgets.update(c, m, ids, RGWidgets::today);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        RGWidgets.update(c, m, new int[] { id }, RGWidgets::today);
    }
}
