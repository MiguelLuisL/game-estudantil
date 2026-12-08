package com.maldicao.estudantil;

import android.annotation.SuppressLint;
import android.app.ActivityOptions;
import android.app.Presentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.DisplayMetrics;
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

import java.lang.ref.WeakReference;

public class MainActivity extends AppCompatActivity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html";
    private static WeakReference<MainActivity> activeMainActivity = new WeakReference<>(null);
    private static volatile String lastSecondaryDisplayError = null;

    private WebViewAssetLoader assetLoader;
    private WebView webView;
    private WebView presentationWebView;
    private GameDisplayPresentation secondaryPresentation;
    private boolean isFullscreen = true;
    private boolean secondaryActivityOpen = false;
    private boolean mainWebViewPaused = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        activeMainActivity = new WeakReference<>(this);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyImmersiveMode(true);

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView = createGameWebView(false);
        NativeDualScreenRelay.attach(webView, false);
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

        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl(START_URL);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createGameWebView(boolean isSecondary) {
        Context webViewContext = isSecondary && secondaryPresentation != null
                ? secondaryPresentation.getContext()
                : this;
        WebView view = new WebView(webViewContext);
        view.setBackgroundColor(Color.parseColor(isSecondary ? "#08070c" : "#070709"));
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
        Display primaryDisplay = getWindowManager().getDefaultDisplay();
        int primaryDisplayId = primaryDisplay != null ? primaryDisplay.getDisplayId() : Display.DEFAULT_DISPLAY;
        for (Display display : manager.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            if (display.getDisplayId() != primaryDisplayId && display.getState() != Display.STATE_OFF) return display;
        }
        for (Display display : manager.getDisplays()) {
            if (display.getDisplayId() != primaryDisplayId && display.getState() != Display.STATE_OFF) return display;
        }
        return null;
    }

    private boolean canLaunchActivityOnSecondaryDisplay() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                getPackageManager().hasSystemFeature(PackageManager.FEATURE_ACTIVITIES_ON_SECONDARY_DISPLAYS);
    }

    private boolean isInternalDisplay(Display display) {
        // Keep the app compilable against older Android SDKs while using the public display type
        // when the running framework exposes it.
        try {
            Object internalType = Display.class.getField("TYPE_INTERNAL").get(null);
            Object displayType = Display.class.getMethod("getType").invoke(display);
            return internalType instanceof Integer && internalType.equals(displayType);
        } catch (Exception ignored) {
            return false;
        }
    }

    private String getSecondaryDisplayInfo() {
        Display display = findSecondaryDisplay();
        if (lastSecondaryDisplayError != null) return "ERROR: " + lastSecondaryDisplayError;
        if (display == null) return "No second Android display exposed to this app";
        DisplayMetrics metrics = new DisplayMetrics();
        display.getRealMetrics(metrics);
        String route = isInternalDisplay(display) && canLaunchActivityOnSecondaryDisplay()
                ? "secondary Activity"
                : "Presentation / secondary display";
        return route + " · " + display.getName() + " · " + metrics.widthPixels + "×" + metrics.heightPixels +
                " px · ID " + display.getDisplayId();
    }

    private void openSecondaryDisplay() {
        if (isFinishing() || isDestroyed() || secondaryActivityOpen || secondaryPresentation != null) return;
        Display display = findSecondaryDisplay();
        if (display == null) {
            reportSecondaryDisplayError("No active secondary display was returned by DisplayManager");
            return;
        }
        lastSecondaryDisplayError = null;

        // Built-in AYN Thor panels are internal displays. Android 13 can reject TYPE_PRESENTATION
        // on such panels, so prefer an Activity explicitly launched on that display when supported.
        if (isInternalDisplay(display) && launchCompanionActivity(display)) return;

        if (showPresentation(display)) return;

        // Firmware variants differ; if Presentation was rejected, try Android's secondary-Activity route.
        if (launchCompanionActivity(display)) return;
        String reason = lastSecondaryDisplayError;
        reportSecondaryDisplayError(reason != null ? reason : "Android rejected Presentation and secondary Activity");
    }

    private boolean launchCompanionActivity(Display display) {
        if (!canLaunchActivityOnSecondaryDisplay()) return false;
        try {
            secondaryActivityOpen = true;
            Intent intent = DualScreenActivity.createIntent(this, display.getDisplayId());
            ActivityOptions options = ActivityOptions.makeBasic();
            options.setLaunchDisplayId(display.getDisplayId());
            startActivity(intent, options.toBundle());
            return true;
        } catch (Exception error) {
            secondaryActivityOpen = false;
            lastSecondaryDisplayError = "Secondary Activity launch failed: " + error.getClass().getSimpleName();
            return false;
        }
    }

    private boolean showPresentation(Display display) {
        try {
            secondaryPresentation = new GameDisplayPresentation(this, display);
            secondaryPresentation.show();
            lastSecondaryDisplayError = null;
            NativeDualScreenRelay.send(true, "{\"kind\":\"native_error\",\"data\":\"\"}");
            return true;
        } catch (Exception error) {
            secondaryPresentation = null;
            lastSecondaryDisplayError = "Presentation rejected: " + error.getClass().getSimpleName();
            return false;
        }
    }

    private void closeSecondaryDisplay() {
        runOnUiThread(() -> {
            if (secondaryActivityOpen) DualScreenActivity.finishCurrent();
            if (secondaryPresentation != null) {
                try { secondaryPresentation.dismiss(); } catch (Exception ignored) {}
                secondaryPresentation = null;
            }
        });
    }

    static void reportSecondaryDisplayError(String message) {
        MainActivity activity = activeMainActivity.get();
        lastSecondaryDisplayError = message;
        if (activity != null) activity.secondaryActivityOpen = false;
        String payload = "{\"kind\":\"native_error\",\"data\":" + JSONObject.quote(message) + "}";
        NativeDualScreenRelay.send(true, payload);
    }

    static void onSecondaryDisplayStarted() {
        MainActivity activity = activeMainActivity.get();
        lastSecondaryDisplayError = null;
        if (activity != null) activity.secondaryActivityOpen = true;
        NativeDualScreenRelay.send(true, "{\"kind\":\"native_error\",\"data\":\"\"}");
    }

    static void onSecondaryDisplayClosed() {
        MainActivity activity = activeMainActivity.get();
        if (activity != null) activity.secondaryActivityOpen = false;
    }

    private final class GameDisplayPresentation extends Presentation {
        GameDisplayPresentation(Context context, Display display) { super(context, display); }

        @Override
        protected void onCreate(Bundle savedInstanceState) {
            super.onCreate(savedInstanceState);
            presentationWebView = createGameWebView(true);
            NativeDualScreenRelay.attach(presentationWebView, true);
            setContentView(presentationWebView, new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
            ));
            presentationWebView.loadUrl(START_URL + "?screen=bottom");
        }

        @Override
        protected void onStop() {
            NativeDualScreenRelay.send(true, "{\"kind\":\"hb_bye\"}");
            WebView closing = presentationWebView;
            presentationWebView = null;
            secondaryPresentation = null;
            if (closing != null) {
                NativeDualScreenRelay.detach(closing, true);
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
        resumeMainWebView();
        applyImmersiveMode(isFullscreen);
    }

    @Override
    protected void onPause() {
        // Do not stop the main game loop when Android gives input focus to the bottom-screen Activity.
        if (!secondaryActivityOpen && secondaryPresentation == null) pauseMainWebView();
        super.onPause();
    }

    @Override
    protected void onStop() {
        pauseMainWebView();
        super.onStop();
    }

    private void pauseMainWebView() {
        if (webView != null && !mainWebViewPaused) {
            webView.onPause();
            mainWebViewPaused = true;
        }
    }

    private void resumeMainWebView() {
        if (webView != null) {
            webView.onResume();
            mainWebViewPaused = false;
        }
    }

    @Override
    protected void onDestroy() {
        closeSecondaryDisplay();
        if (webView != null) {
            NativeDualScreenRelay.detach(webView, false);
            webView.destroy();
            webView = null;
        }
        MainActivity current = activeMainActivity.get();
        if (current == this) activeMainActivity = new WeakReference<>(null);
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
            NativeDualScreenRelay.send(isSecondary, message);
        }
        @JavascriptInterface public void quit() { runOnUiThread(MainActivity.this::finishAffinity); }
        @JavascriptInterface public void toggleFullscreen() { runOnUiThread(() -> applyImmersiveMode(!isFullscreen)); }
        @JavascriptInterface public boolean isFullscreen() { return isFullscreen; }
    }
}
