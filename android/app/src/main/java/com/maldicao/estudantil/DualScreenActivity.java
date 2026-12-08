package com.maldicao.estudantil;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

/** Hosts the touch/status companion UI on built-in panels that reject Presentation windows. */
public class DualScreenActivity extends AppCompatActivity {
    private static java.lang.ref.WeakReference<DualScreenActivity> activeInstance = new java.lang.ref.WeakReference<>(null);
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html?screen=bottom";
    private static final String EXTRA_TARGET_DISPLAY_ID = "secondary_target_display_id";

    private WebViewAssetLoader assetLoader;
    private WebView webView;

    static Intent createIntent(android.content.Context context, int displayId) {
        Intent intent = new Intent(context, DualScreenActivity.class);
        intent.putExtra(EXTRA_TARGET_DISPLAY_ID, displayId);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return intent;
    }

    static void finishCurrent() {
        DualScreenActivity activity = activeInstance.get();
        if (activity != null) activity.runOnUiThread(activity::finish);
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        activeInstance = new java.lang.ref.WeakReference<>(this);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyImmersiveMode();

        int expectedDisplayId = getIntent().getIntExtra(EXTRA_TARGET_DISPLAY_ID, -1);
        android.view.Display currentDisplay = getWindowManager().getDefaultDisplay();
        int actualDisplayId = currentDisplay != null ? currentDisplay.getDisplayId() : -1;
        if (expectedDisplayId < 0 || actualDisplayId != expectedDisplayId) {
            MainActivity.reportSecondaryDisplayError(
                    "Secondary activity opened on display " + actualDisplayId + " instead of " + expectedDisplayId
            );
            finish();
            return;
        }
        MainActivity.onSecondaryDisplayStarted();

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView = createCompanionWebView();
        NativeDualScreenRelay.attach(webView, true);
        setContentView(webView);
        // Keep controller/keyboard focus on the main game while still allowing touch on this panel.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        webView.loadUrl(START_URL);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createCompanionWebView() {
        WebView view = new WebView(this);
        view.setBackgroundColor(Color.parseColor("#08070c"));
        view.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        view.setHapticFeedbackEnabled(false);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebViewClient(new WebViewClientCompat() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    @NonNull WebView target,
                    @NonNull WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (ASSET_HOST.equalsIgnoreCase(uri.getHost())) {
                    String path = uri.getPath();
                    if (path == null || path.equals("/")) path = "/index.html";
                    String mappedPath = path.startsWith("/assets/www/") ? path : "/assets/www" + path;
                    Uri rewritten = uri.buildUpon().path(mappedPath).build();
                    WebResourceResponse response = assetLoader.shouldInterceptRequest(rewritten);
                    if (response != null) return response;
                    if (request.isForMainFrame()) {
                        return assetLoader.shouldInterceptRequest(
                                uri.buildUpon().path("/assets/www/index.html").build()
                        );
                    }
                }
                return super.shouldInterceptRequest(target, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                    @NonNull WebView target,
                    @NonNull WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (ASSET_HOST.equalsIgnoreCase(uri.getHost())) return false;
                String scheme = uri.getScheme();
                if ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                }
                return true;
            }
        });
        view.addJavascriptInterface(new CompanionNativeBridge(), "androidNativeApp");
        return view;
    }

    private void applyImmersiveMode() {
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller == null) return;
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        applyImmersiveMode();
    }

    @Override
    protected void onPause() {
        // The companion can be visible while the primary game Activity owns input focus.
        super.onPause();
    }

    @Override
    protected void onStop() {
        if (webView != null) webView.onPause();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            NativeDualScreenRelay.send(true, "{\"kind\":\"hb_bye\"}");
            NativeDualScreenRelay.detach(webView, true);
            webView.removeAllViews();
            webView.destroy();
            webView = null;
        }
        MainActivity.onSecondaryDisplayClosed();
        if (activeInstance.get() == this) activeInstance = new java.lang.ref.WeakReference<>(null);
        super.onDestroy();
    }

    private final class CompanionNativeBridge {
        @JavascriptInterface public boolean isAndroidApk() { return true; }
        @JavascriptInterface public void postDualScreenMessage(String message) {
            NativeDualScreenRelay.send(true, message);
        }
    }
}
