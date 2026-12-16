package app.roningakuen.twa;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * Google Play uygulama içi güncelleme (Play In-App Updates). js/update.js çağırır.
 * check(): Play'de bu kullanıcıya açılmış daha yeni bir sürüm var mı? (yalnız Play'den yüklenen uygulamada çalışır;
 *          Play'den yüklenmemişse hata döner ve web tarafı app-version.json'a bakar)
 * start(): Play'in tam ekran güncelleme akışını açar; olmazsa Play Store sayfasını açar.
 * openStore(): Play Store'daki uygulama sayfasını açar.
 * Güncelleme yarıda kaldıysa (uygulama arka plana atıldı) uygulama öne gelince akış kaldığı yerden sürer.
 */
@CapacitorPlugin(name = "RGUpdate")
public class RGUpdatePlugin extends Plugin {

    private AppUpdateManager manager;

    private AppUpdateManager mgr() {
        if (manager == null) manager = AppUpdateManagerFactory.create(getContext());
        return manager;
    }

    @PluginMethod
    public void check(PluginCall call) {
        try {
            mgr().getAppUpdateInfo()
                .addOnSuccessListener(info -> {
                    JSObject r = new JSObject();
                    int a = info.updateAvailability();
                    r.put("current", BuildConfig.VERSION_CODE);
                    r.put("available", a == UpdateAvailability.UPDATE_AVAILABLE);
                    r.put("inProgress", a == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS);
                    r.put("availableVersionCode", info.availableVersionCode());
                    r.put("immediateAllowed", info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE));
                    r.put("flexibleAllowed", info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE));
                    Integer days = info.clientVersionStalenessDays();
                    r.put("stalenessDays", days == null ? -1 : days);
                    r.put("priority", info.updatePriority());
                    call.resolve(r);
                })
                .addOnFailureListener(e -> call.reject("check_failed: " + e.getMessage()));
        } catch (Exception e) {
            call.reject("check_failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        try {
            mgr().getAppUpdateInfo()
                .addOnSuccessListener(info -> {
                    int a = info.updateAvailability();
                    boolean can = (a == UpdateAvailability.UPDATE_AVAILABLE || a == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS)
                        && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
                    if (!can) {
                        openPlay();
                        JSObject r = new JSObject();
                        r.put("mode", "store");
                        call.resolve(r);
                        return;
                    }
                    runFlow(info, call);
                })
                .addOnFailureListener(e -> {
                    openPlay();
                    JSObject r = new JSObject();
                    r.put("mode", "store");
                    call.resolve(r);
                });
        } catch (Exception e) {
            openPlay();
            JSObject r = new JSObject();
            r.put("mode", "store");
            call.resolve(r);
        }
    }

    @PluginMethod
    public void openStore(PluginCall call) {
        openPlay();
        call.resolve();
    }

    private void runFlow(AppUpdateInfo info, PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                mgr().startUpdateFlow(info, getActivity(), AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE))
                    .addOnSuccessListener(code -> {
                        if (call == null) return;
                        JSObject r = new JSObject();
                        r.put("mode", "play");
                        r.put("resultCode", code);
                        call.resolve(r);
                    })
                    .addOnFailureListener(e -> {
                        openPlay();
                        if (call == null) return;
                        JSObject r = new JSObject();
                        r.put("mode", "store");
                        call.resolve(r);
                    });
            } catch (Exception e) {
                openPlay();
                if (call != null) {
                    JSObject r = new JSObject();
                    r.put("mode", "store");
                    call.resolve(r);
                }
            }
        });
    }

    /** Play'in önerdiği gibi: tam ekran güncelleme yarıda kaldıysa uygulama öne gelince akışı yeniden göster. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (manager == null) return; // bu oturumda güncelleme hiç başlatılmadı
        manager.getAppUpdateInfo().addOnSuccessListener(info -> {
            if (info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) runFlow(info, null);
        });
    }

    private void openPlay() {
        String id = getContext().getPackageName();
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + id));
        i.setPackage("com.android.vending");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
        } catch (ActivityNotFoundException e) {
            Intent w = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + id));
            w.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { getContext().startActivity(w); } catch (Exception ignored) { }
        }
    }
}
