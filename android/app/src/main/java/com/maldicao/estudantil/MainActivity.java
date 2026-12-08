package com.maldicao.estudantil;

import android.annotation.SuppressLint;
import android.app.Presentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.Display;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import org.json.JSONObject;

public class MainActivity extends AppCompatActivity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html";

    private WebViewAssetLoader assetLoader;
    private WebView webView;
    private WebView secondaryWebView;
    private GameDisplayPresentation secondaryPresentation;
    private boolean isFullscreen = true;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyImmersiveMode(true);

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView = createGameWebView(false);
        setContentView(webView);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));",
                            null
                    );
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createGameWebView(boolean isSecondary) {
        Context webViewContext = isSecondary && secondaryPresentation != null ? secondaryPresentation.getContext() : this;
        WebView view = new WebView(webViewContext);
        view.setBackgroundColor(Color.parseColor("#070709"));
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
        view.addJavascriptInterface(new AndroidNativeBridge(isSecondary), "androidNativeApp");
        return view;
    }

    private Display findSecondaryDisplay() {
        DisplayManager manager = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        if (manager == null) return null;
        int primaryDisplayId = getDisplay() != null ? getDisplay().getDisplayId() : Display.DEFAULT_DISPLAY;
        // Prefer a display explicitly marked by Android as presentation-capable.
        for (Display display : manager.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            if (display.getDisplayId() != primaryDisplayId && display.getState() != Display.STATE_OFF) {
                return display;
            }
        }
        // Some handhelds expose their built-in lower panel without the presentation category.
        for (Display display : manager.getDisplays()) {
            if (display.getDisplayId() != primaryDisplayId && display.getState() != Display.STATE_OFF) {
                return display;
            }
        }
        return null;
    }

    private String getSecondaryDisplayInfo() {
        Display display = findSecondaryDisplay();
        if (display == null) return "No second Android display exposed to this app";
        android.util.DisplayMetrics metrics = new android.util.DisplayMetrics();
        display.getRealMetrics(metrics);
        return display.getName() + " · " + metrics.widthPixels + "×" + metrics.heightPixels + " px · ID " + display.getDisplayId();
    }

    private void openSecondaryDisplay() {
        if (isFinishing() || isDestroyed() || secondaryPresentation != null) return;
        Display display = findSecondaryDisplay();
        if (display == null) return;
        try {
            if (secondaryPresentation != null) secondaryPresentation.dismiss();
            secondaryPresentation = new GameDisplayPresentation(this, display);
            secondaryPresentation.show();
        } catch (Exception error) {
            secondaryPresentation = null;
            secondaryWebView = null;
        }
    }

    private void closeSecondaryDisplay() {
        runOnUiThread(() -> {
            if (secondaryPresentation != null) {
                try { secondaryPresentation.dismiss(); } catch (Exception ignored) {}
                secondaryPresentation = null;
                secondaryWebView = null;
            }
        });
    }

    private void relayDualScreenMessage(String serialized, boolean fromSecondary) {
        runOnUiThread(() -> {
            WebView target = fromSecondary ? webView : secondaryWebView;
            if (target == null) return;
            String quoted = JSONObject.quote(serialized == null ? "{}" : serialized);
            target.evaluateJavascript(
                    "window.__maldicaoReceiveNativeDualScreenMessage && window.__maldicaoReceiveNativeDualScreenMessage(" + quoted + ");",
                    null
            );
        });
    }

    private final class GameDisplayPresentation extends Presentation {
        GameDisplayPresentation(Context context, Display display) {
            super(context, display);
        }

        @Override
        protected void onCreate(Bundle savedInstanceState) {
            super.onCreate(savedInstanceState);
            secondaryWebView = createGameWebView(true);
            setContentView(secondaryWebView, new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
            ));
            secondaryWebView.loadUrl(START_URL + "?screen=bottom");
        }

        @Override
        protected void onStop() {
            relayDualScreenMessage("{\"kind\":\"hb_bye\"}", true);
            WebView closing = secondaryWebView;
            secondaryWebView = null;
            secondaryPresentation = null;
            if (closing != null) {
                closing.removeAllViews();
                closing.destroy();
            }
            super.onStop();
        }
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        applyImmersiveMode(isFullscreen);
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (secondaryPresentation != null) {
            try { secondaryPresentation.dismiss(); } catch (Exception ignored) {}
            secondaryPresentation = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void applyImmersiveMode(boolean fullscreen) {
        isFullscreen = fullscreen;
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller == null) return;
        if (fullscreen) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars());
        }
    }

    private final class AndroidNativeBridge {
        private final boolean isSecondary;
        AndroidNativeBridge(boolean isSecondary) { this.isSecondary = isSecondary; }

        @JavascriptInterface
        public void openArena() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://arena.ai/chat"))); }
                catch (Exception ignored) {}
            });
        }

        @JavascriptInterface public boolean isAndroidApk() { return true; }
        @JavascriptInterface public boolean hasSecondaryDisplay() { return findSecondaryDisplay() != null; }
        @JavascriptInterface public String getSecondaryDisplayInfo() { return MainActivity.this.getSecondaryDisplayInfo(); }
        @JavascriptInterface public boolean openDualScreen() {
            if (findSecondaryDisplay() == null) return false;
            runOnUiThread(MainActivity.this::openSecondaryDisplay);
            return true;
        }
        @JavascriptInterface public void closeDualScreen() { closeSecondaryDisplay(); }
        @JavascriptInterface public void postDualScreenMessage(String message) {
            relayDualScreenMessage(message, isSecondary);
        }
        @JavascriptInterface public void quit() { runOnUiThread(MainActivity.this::finishAffinity); }
        @JavascriptInterface public void toggleFullscreen() { runOnUiThread(() -> applyImmersiveMode(!isFullscreen)); }
        @JavascriptInterface public boolean isFullscreen() { return isFullscreen; }
    }
}
