package com.maldicao.estudantil;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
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

import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class MainActivity extends AppCompatActivity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html";
    private static final String[] GAME_LANGUAGES = {
            "pt-PT", "pt-BR", "es-ES", "fr-FR", "en-US", "it-IT", "zh-CN"
    };

    private WebView webView;
    private TextToSpeech textToSpeech;
    private volatile boolean speechReady = false;
    private final Set<String> speechLanguageRoots = ConcurrentHashMap.newKeySet();
    private boolean isFullscreen = true;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyImmersiveMode(true);
        initializeTextToSpeech();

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

    private void initializeTextToSpeech() {
        textToSpeech = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS || textToSpeech == null) {
                speechReady = false;
                return;
            }
            textToSpeech.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
            for (String tag : GAME_LANGUAGES) {
                Locale locale = Locale.forLanguageTag(tag);
                int availability = textToSpeech.isLanguageAvailable(locale);
                if (availability < TextToSpeech.LANG_AVAILABLE) {
                    availability = textToSpeech.isLanguageAvailable(
                            new Locale(locale.getLanguage())
                    );
                }
                if (availability >= TextToSpeech.LANG_AVAILABLE) {
                    speechLanguageRoots.add(locale.getLanguage().toLowerCase(Locale.ROOT));
                }
            }
            textToSpeech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {
                    postTtsEvent("android-native-tts-start", utteranceId);
                }

                @Override
                public void onDone(String utteranceId) {
                    postTtsEvent("android-native-tts-end", utteranceId);
                }

                @Override
                public void onError(String utteranceId) {
                    postTtsEvent("android-native-tts-error", utteranceId);
                }

                @Override
                public void onStop(String utteranceId, boolean interrupted) {
                    postTtsEvent("android-native-tts-end", utteranceId);
                }
            });
            speechReady = true;
            postTtsEvent("android-native-tts-ready", "ready");
        });
    }

    private void postTtsEvent(String eventName, String utteranceId) {
        WebView view = webView;
        if (view == null) return;
        String safeId = utteranceId == null ? "" : utteranceId.replaceAll("[^A-Za-z0-9_-]", "");
        String script = "window.dispatchEvent(new CustomEvent('" + eventName
                + "',{detail:{id:'" + safeId + "'}}));";
        view.post(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private boolean speakWithAndroidTts(
            String text,
            String languageTag,
            float rate,
            float pitch,
            float volume,
            String utteranceId
    ) {
        if (!speechReady || textToSpeech == null || text == null || text.trim().isEmpty()) {
            return false;
        }

        Locale locale = Locale.forLanguageTag(languageTag == null ? "en" : languageTag);
        String languageRoot = locale.getLanguage().toLowerCase(Locale.ROOT);
        if (!speechLanguageRoots.contains(languageRoot)) return false;

        int languageResult = textToSpeech.setLanguage(locale);
        if (languageResult < TextToSpeech.LANG_AVAILABLE) {
            languageResult = textToSpeech.setLanguage(new Locale(locale.getLanguage()));
        }
        if (languageResult < TextToSpeech.LANG_AVAILABLE) return false;

        textToSpeech.setSpeechRate(Math.max(0.65f, Math.min(1.5f, rate)));
        textToSpeech.setPitch(Math.max(0.5f, Math.min(1.8f, pitch)));
        Bundle parameters = new Bundle();
        parameters.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, Math.max(0f, Math.min(1f, volume)));
        String id = utteranceId == null ? "voice" : utteranceId.replaceAll("[^A-Za-z0-9_-]", "");
        int result = textToSpeech.speak(text, TextToSpeech.QUEUE_FLUSH, parameters, id);
        return result == TextToSpeech.SUCCESS;
    }

    private void stopAndroidTts() {
        if (textToSpeech != null && speechReady) {
            textToSpeech.stop();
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
    }

    @Override
    protected void onPause() {
        stopAndroidTts();
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        stopAndroidTts();
        if (textToSpeech != null) {
            textToSpeech.shutdown();
            textToSpeech = null;
        }
        speechReady = false;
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
        public boolean isAndroidApk() {
            return true;
        }

        @JavascriptInterface
        public boolean speakText(String text, String languageTag, float rate, float pitch, float volume, String utteranceId) {
            if (!speechReady || text == null || text.trim().isEmpty()) return false;
            Locale locale = Locale.forLanguageTag(languageTag == null ? "en" : languageTag);
            if (!speechLanguageRoots.contains(locale.getLanguage().toLowerCase(Locale.ROOT))) return false;
            runOnUiThread(() -> speakWithAndroidTts(text, languageTag, rate, pitch, volume, utteranceId));
            return true;
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(MainActivity.this::stopAndroidTts);
        }

        @JavascriptInterface
        public boolean isSpeechReady() {
            return speechReady;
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
