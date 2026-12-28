package com.instinct.ghureifa;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {
    private WebView web;
    static MainActivity current;
    private GoogleApi gapi;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        current = this;
        gapi = new GoogleApi(this);
        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().setStatusBarColor(Color.parseColor("#F4F1EA"));
        }
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setDatabaseEnabled(true);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setDisplayZoomControls(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(Color.parseColor("#F4F1EA"));
        web.setVerticalScrollBarEnabled(true);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_ALWAYS);
        web.setFocusable(true);
        web.requestFocus();
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
        handleRedirect(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleRedirect(intent);
    }

    private void handleRedirect(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        final String uri = intent.getData().toString();
        if (!uri.startsWith("com.instinct.ghureifa:") && !uri.startsWith("com.googleusercontent.apps.")) return;
        new Thread(new Runnable() {
            public void run() {
                String err = gapi.finish(uri);
                js(err == null ? "window.__gaStage&&window.__gaStage('connected')"
                               : "window.__gaStage&&window.__gaStage('error','" + err.replace("'", " ") + "')");
            }
        }).start();
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        super.onBackPressed();
    }

    /* ---------- calls back into the page ---------- */
    private void js(final String code) {
        if (web == null) return;
        web.post(new Runnable() {
            public void run() {
                if (web != null) web.evaluateJavascript(code, null);
            }
        });
    }

    void onInstallResult(int status, String message) {
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            js("window.__updStage&&window.__updStage('confirm')");
        } else if (status == PackageInstaller.STATUS_SUCCESS) {
            js("window.__updStage&&window.__updStage('installed')");
        } else {
            String m = message == null ? "" : message.replace("\\", " ").replace("'", " ");
            js("window.__updStage&&window.__updStage('failed','" + m + "')");
        }
    }

    /* ---------- download + install ---------- */
    private void download(final String url, final String ver) {
        File out = new File(getCacheDir(), "ghureifa-update.apk");
        HttpURLConnection c = null;
        try {
            js("window.__updStage&&window.__updStage('start')");
            URL u = new URL(url);
            c = (HttpURLConnection) u.openConnection();
            c.setInstanceFollowRedirects(true);
            c.setConnectTimeout(20000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "ghureifa-android");
            c.setRequestProperty("Accept", "application/octet-stream");
            int code = c.getResponseCode();
            if (code != 200) throw new Exception("HTTP " + code);
            long total = c.getContentLengthLong();
            InputStream in = c.getInputStream();
            FileOutputStream fo = new FileOutputStream(out);
            byte[] buf = new byte[65536];
            long done = 0;
            int r, last = -1;
            while ((r = in.read(buf)) > 0) {
                fo.write(buf, 0, r);
                done += r;
                if (total > 0) {
                    int pct = (int) (done * 100 / total);
                    if (pct != last) { last = pct; js("window.__updStage&&window.__updStage('progress'," + pct + ")"); }
                }
            }
            fo.flush(); fo.close(); in.close();
            if (total > 0 && done != total) throw new Exception("download incomplete");
            install(out);
        } catch (Exception e) {
            String m = String.valueOf(e.getMessage()).replace("\\", " ").replace("'", " ");
            js("window.__updStage&&window.__updStage('error','" + m + "')");
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void install(File apk) {
        try {
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp =
                    new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            int id = pi.createSession(sp);
            PackageInstaller.Session session = pi.openSession(id);
            OutputStream os = session.openWrite("base.apk", 0, apk.length());
            FileInputStream in = new FileInputStream(apk);
            byte[] buf = new byte[65536];
            int r;
            while ((r = in.read(buf)) > 0) os.write(buf, 0, r);
            in.close();
            session.fsync(os);
            os.close();
            Intent cb = new Intent(this, InstallReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pend = PendingIntent.getBroadcast(this, id, cb, flags);
            session.commit(pend.getIntentSender());
        } catch (Exception e) {
            String m = String.valueOf(e.getMessage()).replace("\\", " ").replace("'", " ");
            js("window.__updStage&&window.__updStage('error','" + m + "')");
        }
    }

    public class Bridge {
        /** Opens a channel link in the YouTube app when installed, else the browser. */
        @JavascriptInterface
        public void openUrl(String url) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception e) {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(i);
                } catch (Exception ignored) {}
            }
        }

        @JavascriptInterface
        public String platform() { return "android"; }

        /* ---------- app update check (native: no CORS, real error codes) ---------- */
        @JavascriptInterface
        public String checkUpdate() {
            return UpdateCheck.run();
        }


        /* ---------- Google account ---------- */
        @JavascriptInterface
        public String googleStatus() {
            try {
                return new org.json.JSONObject().put("connected", gapi.connected())
                        .put("clientId", GoogleApi.CLIENT_ID).toString();
            } catch (Exception e) { return "{\"connected\":false}"; }
        }

        @JavascriptInterface
        public String googleRedirectKind() {
            return "{\"kind\":\"" + gapi.redirectVariant() + "\"}";
        }

        @JavascriptInterface
        public String googleSetRedirectKind(String v) {
            gapi.setRedirectVariant(v);
            return "{\"ok\":true,\"kind\":\"" + gapi.redirectVariant() + "\"}";
        }

        @JavascriptInterface
        public void googleSignIn() {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(gapi.authUrl()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception e) {
                js("window.__gaStage&&window.__gaStage('error','مفيش متصفح')");
            }
        }

        @JavascriptInterface
        public String googleSignOut() {
            gapi.signOut();
            return "{\"ok\":true}";
        }

        @JavascriptInterface
        public String googleSubscriptions() {
            return gapi.subscriptions().toString();
        }

        @JavascriptInterface
        public String googleUnsubscribe(String subId) {
            return gapi.unsubscribe(subId).toString();
        }

        @JavascriptInterface
        public String googleSubscribe(String channelId) {
            return gapi.subscribe(channelId).toString();
        }

        @JavascriptInterface
        public int versionCode() {
            try {
                PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
                return p.versionCode;
            } catch (Exception e) { return 0; }
        }

        @JavascriptInterface
        public String versionName() {
            try {
                PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
                return p.versionName == null ? "" : p.versionName;
            } catch (Exception e) { return ""; }
        }

        /** Android 8+ needs the user to allow installs from this app. */
        @JavascriptInterface
        public boolean canInstall() {
            if (Build.VERSION.SDK_INT >= 26) {
                return getPackageManager().canRequestPackageInstalls();
            }
            return true;
        }

        @JavascriptInterface
        public void openInstallSettings() {
            if (Build.VERSION.SDK_INT >= 26) {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName()));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception ignored) {}
            }
        }

        /** Downloads the release APK with progress, then opens the system installer. */
        @JavascriptInterface
        public void update(final String url, final String ver) {
            new Thread(new Runnable() {
                public void run() { download(url, ver); }
            }).start();
        }
    }
}
