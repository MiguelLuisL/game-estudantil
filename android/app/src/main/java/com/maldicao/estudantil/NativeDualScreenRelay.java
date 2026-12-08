package com.maldicao.estudantil;

import android.webkit.WebView;

import org.json.JSONObject;

import java.lang.ref.WeakReference;

/** Small in-process bridge between the primary and secondary WebViews. */
final class NativeDualScreenRelay {
    private static WeakReference<WebView> primary = new WeakReference<>(null);
    private static WeakReference<WebView> secondary = new WeakReference<>(null);

    private NativeDualScreenRelay() {}

    static synchronized void attach(WebView view, boolean isSecondary) {
        if (isSecondary) secondary = new WeakReference<>(view);
        else primary = new WeakReference<>(view);
    }

    static synchronized void detach(WebView view, boolean isSecondary) {
        WebView current = (isSecondary ? secondary : primary).get();
        if (current != view) return;
        if (isSecondary) secondary = new WeakReference<>(null);
        else primary = new WeakReference<>(null);
    }

    static void send(boolean fromSecondary, String serialized) {
        WebView target;
        synchronized (NativeDualScreenRelay.class) {
            target = (fromSecondary ? primary : secondary).get();
        }
        if (target == null) return;
        String quoted = JSONObject.quote(serialized == null ? "{}" : serialized);
        target.post(() -> target.evaluateJavascript(
                "window.__maldicaoReceiveNativeDualScreenMessage && window.__maldicaoReceiveNativeDualScreenMessage(" + quoted + ");",
                null
        ));
    }
}
