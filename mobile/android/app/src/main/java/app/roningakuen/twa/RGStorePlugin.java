package app.roningakuen.twa;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.android.installreferrer.api.ReferrerDetails;

/**
 * Google Play uygulama içi değerlendirme ve telefonun paylaş menüsü. js/rate.js çağırır.
 * review(): Play'in kendi "değerlendir" penceresini ister. Google pencereyi kendi kotasıyla sınırlar; gösterilip gösterilmediği
 *           ve verilen puan uygulamaya bildirilmez (Play kuralı). Ne zaman isteneceğine js/rate.js karar verir (seyrek, şartlı).
 * share({ text, title }): Android paylaş menüsü (WhatsApp, Telegram, …). Android WebView'da Web Share API yok, bu yüzden yerel.
 * installRef(): Play Install Referrer: uygulama Play'e hangi bağlantıdan gelinerek kurulduysa onun etiketi
 *           (ör. "utm_source=google-play&utm_medium=organic"). js/metrics.js yalnız kaynak adını ve kampanya etiketini sayar, bir kez.
 */
@CapacitorPlugin(name = "RGStore")
public class RGStorePlugin extends Plugin {

    @PluginMethod
    public void review(PluginCall call) {
        try {
            ReviewManager manager = ReviewManagerFactory.create(getContext());
            manager.requestReviewFlow().addOnCompleteListener(task -> {
                if (!task.isSuccessful()) {
                    call.reject("review_unavailable");
                    return;
                }
                ReviewInfo info = task.getResult();
                getActivity().runOnUiThread(() -> {
                    try {
                        manager.launchReviewFlow(getActivity(), info).addOnCompleteListener(done -> {
                            JSObject r = new JSObject();
                            r.put("done", true);
                            call.resolve(r);
                        });
                    } catch (Exception e) {
                        call.reject("review_failed: " + e.getMessage());
                    }
                });
            });
        } catch (Exception e) {
            call.reject("review_failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void share(PluginCall call) {
        String text = call.getString("text", "");
        String title = call.getString("title", "Ronin Gakuen");
        try {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, text);
            send.putExtra(Intent.EXTRA_SUBJECT, title);
            Intent chooser = Intent.createChooser(send, title);
            getActivity().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject("share_failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void installRef(PluginCall call) {
        try {
            InstallReferrerClient client = InstallReferrerClient.newBuilder(getContext()).build();
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int code) {
                    JSObject r = new JSObject();
                    try {
                        if (code == InstallReferrerClient.InstallReferrerResponse.OK) {
                            ReferrerDetails d = client.getInstallReferrer();
                            r.put("referrer", d.getInstallReferrer());
                        } else {
                            r.put("referrer", "");
                            r.put("code", code);
                        }
                    } catch (Exception e) {
                        r.put("referrer", "");
                    }
                    try { client.endConnection(); } catch (Exception e) { }
                    call.resolve(r);
                }

                @Override
                public void onInstallReferrerServiceDisconnected() { }
            });
        } catch (Exception e) {
            call.reject("referrer_failed: " + e.getMessage());
        }
    }
}
