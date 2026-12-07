package com.maldicao.estudantil;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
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

import org.json.JSONObject;
import androidx.webkit.WebViewClientCompat;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends AppCompatActivity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html";

    private WebView webView;
    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback networkCallback;
    private boolean isFullscreen = true;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyImmersiveMode(true);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#070709"));
        webView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        webView.setHapticFeedbackEnabled(false);

        WebSettings settings = webView.getSettings();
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

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClientCompat() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    @NonNull WebView view,
                    @NonNull WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (ASSET_HOST.equalsIgnoreCase(uri.getHost())) {
                    String path = uri.getPath();
                    if (path == null || path.equals("/")) {
                        path = "/index.html";
                    }
                    String mappedPath = path.startsWith("/assets/www/")
                            ? path
                            : "/assets/www" + path;
                    Uri rewritten = uri.buildUpon().path(mappedPath).build();
                    WebResourceResponse resp = assetLoader.shouldInterceptRequest(rewritten);
                    if (resp != null) {
                        return resp;
                    }
                    if (request.isForMainFrame()) {
                        return assetLoader.shouldInterceptRequest(
                                uri.buildUpon().path("/assets/www/index.html").build()
                        );
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                    @NonNull WebView view,
                    @NonNull WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (ASSET_HOST.equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                String scheme = uri.getScheme();
                if ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                    }
                }
                return true;
            }
        });

        webView.addJavascriptInterface(new AndroidNativeBridge(), "androidNativeApp");
        setContentView(webView);
        registerNetworkMonitor();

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

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        applyImmersiveMode(isFullscreen);
        publishNativeNetworkChange();
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (connectivityManager != null && networkCallback != null) {
            try {
                connectivityManager.unregisterNetworkCallback(networkCallback);
            } catch (Exception ignored) {
            }
            networkCallback = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void registerNetworkMonitor() {
        connectivityManager = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (connectivityManager == null) {
            return;
        }
        networkCallback = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(@NonNull Network network) {
                publishNativeNetworkChange();
            }

            @Override
            public void onLost(@NonNull Network network) {
                publishNativeNetworkChange();
            }

            @Override
            public void onCapabilitiesChanged(
                    @NonNull Network network,
                    @NonNull NetworkCapabilities capabilities
            ) {
                publishNativeNetworkChange();
            }
        };
        try {
            connectivityManager.registerDefaultNetworkCallback(networkCallback);
        } catch (Exception ignored) {
            networkCallback = null;
        }
    }

    private void publishNativeNetworkChange() {
        if (webView == null) {
            return;
        }
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.dispatchEvent(new Event('native-network-change'))",
                        null
                );
            }
        });
    }

    private String getNetworkInfoJson() {
        JSONObject result = new JSONObject();
        try {
            Network activeNetwork = connectivityManager == null
                    ? null
                    : connectivityManager.getActiveNetwork();
            NetworkCapabilities capabilities = activeNetwork == null || connectivityManager == null
                    ? null
                    : connectivityManager.getNetworkCapabilities(activeNetwork);
            boolean connected = capabilities != null;
            boolean internet = connected
                    && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
            String type = "none";
            if (capabilities != null) {
                if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                    type = "wifi";
                } else if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                    type = "mobile";
                } else if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                    type = "ethernet";
                } else if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) {
                    type = "vpn";
                } else {
                    type = "other";
                }
            }
            boolean metered = connected && connectivityManager.isActiveNetworkMetered();
            result.put("connected", connected);
            result.put("internet", internet);
            result.put("type", type);
            result.put("metered", metered);
        } catch (Exception ignored) {
            try {
                result.put("connected", false);
                result.put("internet", false);
                result.put("type", "unknown");
                result.put("metered", false);
            } catch (Exception ignoredJson) {
            }
        }
        return result.toString();
    }

    private void applyImmersiveMode(boolean fullscreen) {
        isFullscreen = fullscreen;
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller == null) {
            return;
        }
        if (fullscreen) {
            controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars());
        }
    }

    private final class AndroidNativeBridge {
        @JavascriptInterface
        public void requestFreeAssistant(String requestId, String payloadJson) {
            if (requestId == null || requestId.length() > 100 || payloadJson == null || payloadJson.length() > 100_000) {
                return;
            }
            final String safeRequestId = requestId;
            new Thread(() -> {
                int status = 0;
                String responseBody = "";
                HttpURLConnection connection = null;
                try {
                    JSONObject payload = new JSONObject(payloadJson);
                    String path = payload.optString("path", "");
                    String method = payload.optString("method", "");
                    if (!("/v1/models".equals(path) && "GET".equals(method))
                            && !("/v1/chat/completions".equals(path) && "POST".equals(method))) {
                        throw new IllegalArgumentException("Unsupported assistant request");
                    }
                    URL url = new URL("https://oai.endpoints.kepler.ai.cloud.ovh.net" + path);
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setRequestMethod(method);
                    connection.setConnectTimeout(10000);
                    connection.setReadTimeout("POST".equals(method) ? 65000 : 8000);
                    connection.setUseCaches(false);
                    connection.setRequestProperty("Accept", "application/json");
                    if ("POST".equals(method)) {
                        connection.setDoOutput(true);
                        connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                        byte[] requestBody = payload.optString("body", "").getBytes(java.nio.charset.StandardCharsets.UTF_8);
                        try (OutputStream output = connection.getOutputStream()) {
                            output.write(requestBody);
                        }
                    }
                    status = connection.getResponseCode();
                    InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
                    if (stream != null) {
                        StringBuilder response = new StringBuilder();
                        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, java.nio.charset.StandardCharsets.UTF_8))) {
                            String line;
                            while ((line = reader.readLine()) != null) {
                                response.append(line);
                            }
                        }
                        responseBody = response.toString();
                    }
                } catch (Exception error) {
                    responseBody = error.getMessage() == null ? "Network request failed" : error.getMessage();
                } finally {
                    if (connection != null) connection.disconnect();
                }
                final int responseStatus = status;
                final String responseText = responseBody;
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "if (window.__gameAIFreeResponse) window.__gameAIFreeResponse("
                                        + JSONObject.quote(safeRequestId) + ", " + responseStatus + ", "
                                        + JSONObject.quote(responseText) + ");",
                                null
                        );
                    }
                });
            }, "free-ai-request").start();
        }

        @JavascriptInterface
        public String getNetworkInfo() {
            return getNetworkInfoJson();
        }

        @JavascriptInterface
        public void openArena() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://arena.ai/chat")));
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public boolean isAndroidApk() {
            return true;
        }

        @JavascriptInterface
        public void quit() {
            runOnUiThread(MainActivity.this::finishAffinity);
        }

        @JavascriptInterface
        public void toggleFullscreen() {
            runOnUiThread(() -> applyImmersiveMode(!isFullscreen));
        }

        @JavascriptInterface
        public boolean isFullscreen() {
            return isFullscreen;
        }
    }
}
