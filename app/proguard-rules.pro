# app/proguard-rules.pro — ProGuard rules (release minify is currently disabled,
# these rules are kept ready and protect the WebView JS bridge if enabled later)
-keep class com.rtx.ffpnayel.** { *; }
-keepattributes JavascriptInterfaceAnnotation
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class android.webkit.** { *; }
