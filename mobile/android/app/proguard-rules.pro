# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Güncel AGP sade 'proguard-android.txt'yi desteklemiyor (bkz. app/build.gradle); optimizasyonu
# burada kapatıp yalnız küçültme+gizleme (Play'in istediği) bırakıyoruz, riskli R8 optimizasyonu yok.
-dontoptimize

# Capacitor eklentileri adlarıyla (yansıma ile) bulunur; küçültmede adları korunmalı
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keep class com.getcapacitor.** { *; }
-keep class app.roningakuen.twa.** { *; }

# WebView JS köprüsü: @JavascriptInterface metodları adlarıyla JS'ten çağrılır
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# AndroidX Startup: bileşenler AndroidManifest meta-data'sındaki sınıf adıyla yansımayla kurulur
# (2.0.0'da R8 bunu kırıp açılışta çökmeye sebep olmuştu — WorkManager/Room da bu yolla kurulur)
-keep class androidx.startup.** { *; }
-keep class * extends androidx.startup.Initializer { <init>(); }

# WorkManager: Worker/ListenableWorker alt sınıfları Context+WorkerParameters ile adlarıyla oluşturulur
-keep class androidx.work.** { *; }
-keep public class * extends androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}

# Room: üretilen *_Impl sınıfları adlarıyla bulunur
-keep class * extends androidx.room.RoomDatabase
-keep @androidx.room.Entity class * { *; }
-dontwarn androidx.room.**

# Google Play Core (uygulama içi güncelleme/değerlendirme) ve Mobile Ads (AdMob)
-keep class com.google.android.play.core.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-dontwarn com.google.android.play.core.**
-dontwarn com.google.android.gms.ads.**

# Firebase (google-services.json yalnız yayın derlemesinde CI secret'ından eklenir)
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**

-dontwarn kotlin.**
-dontwarn kotlinx.**
-dontwarn org.jetbrains.annotations.**
