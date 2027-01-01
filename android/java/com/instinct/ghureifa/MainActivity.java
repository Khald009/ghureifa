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
import android.content.ContentValues;
import android.os.Environment;
import android.provider.MediaStore;
import java.io.FileOutputStream;
import java.io.OutputStream;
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
        /* blob:/data: downloads can't be handled by the WebView; page code handles those natively.
           Anything else (http links) opens outside the app instead of dying silently. */
        web.setDownloadListener(new android.webkit.DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                if (url == null || url.startsWith("blob:") || url.startsWith("data:")) return;
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Throwable ignored) {}
            }
        });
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
        HttpURLConnection c = null;
        File out = new File(getCacheDir(), "ghureifa-update.apk");
        try {
            js("window.__updStage&&window.__updStage('start')");
            if (url == null || url.trim().length() == 0) throw new Exception("مفيش لينك تحميل");
            String target = url.trim();
            int hop = 0;
            while (true) {
                c = (HttpURLConnection) new URL(target).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(20000);
                c.setReadTimeout(45000);
                c.setRequestProperty("User-Agent", "rewaq-android");
                c.setRequestProperty("Accept", "*/*");
                int code = c.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect();
                    c = null;
                    if (loc == null || loc.length() == 0) throw new Exception("تحويل من غير عنوان");
                    target = loc.startsWith("http") ? loc : new URL(new URL(target), loc).toString();
                    if (++hop > 6) throw new Exception("تحويلات كتير");
                    continue;
                }
                if (code != 200) throw new Exception("HTTP " + code);
                break;
            }
            long total = -1;
            try { total = c.getContentLengthLong(); } catch (Throwable ignored) {}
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
                } else if (done / 1048576 != last) {
                    last = (int) (done / 1048576);
                    js("window.__updStage&&window.__updStage('mb'," + last + ")");
                }
            }
            fo.flush(); fo.close(); in.close();
            if (total > 0 && done != total) throw new Exception("التحميل ناقص");
            if (done < 1048576) throw new Exception("الملف اللي نزل صغير أوي");
            js("window.__updStage&&window.__updStage('installing')");
            install(out);
        } catch (Throwable e) {
            String m = String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()).replace("\\", " ").replace("'", " ");
            js("window.__updStage&&window.__updStage('error','" + m + "')");
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void install(File apk) {
        try {
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                js("window.__updStage&&window.__updStage('error','محتاج تسمح للتطبيق إنه يثبّت تطبيقات')");
                openInstallSettingsFromUi();
                return;
            }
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
        } catch (Throwable e) {
            String m = String.valueOf(e.getMessage() == null ? e.toString() : e.getMessage()).replace("\\", " ").replace("'", " ");
            js("window.__updStage&&window.__updStage('error','" + m + "')");
        }
    }

    private void openInstallSettingsFromUi() {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName()));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Throwable ignored) {}
            }
        });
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

        /**
         * Writes a text file (the channel-triage JSON) on the phone and opens the
         * system share sheet so it can be sent to WhatsApp. Returns JSON:
         * {"ok":true,"name":...,"path":...,"downloads":true|false} or {"ok":false,"error":...}
         */
        @JavascriptInterface
        public String shareJson(String filename, String content) {
            String name = (filename == null || filename.length() == 0)
                    ? "rewaq-channel-triage.json" : filename.replace("/", "_").replace("\\", "_");
            try {
                File dir = ShareProvider.dir(MainActivity.this);
                File f = new File(dir, name);
                FileOutputStream fos = new FileOutputStream(f);
                fos.write(content == null ? "{}".getBytes("UTF-8") : content.getBytes("UTF-8"));
                fos.close();

                boolean inDownloads = false;
                try {
                    if (Build.VERSION.SDK_INT >= 29) {
                        ContentValues v = new ContentValues();
                        v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                        v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/rewaq");
                        Uri dst = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                        if (dst != null) {
                            OutputStream os = getContentResolver().openOutputStream(dst);
                            if (os != null) {
                                os.write(content == null ? "{}".getBytes("UTF-8") : content.getBytes("UTF-8"));
                                os.close();
                                inDownloads = true;
                            }
                        }
                    }
                } catch (Throwable ignored) {}

                final Uri uri = Uri.parse("content://" + ShareProvider.AUTHORITY + "/" + Uri.encode(name));
                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType("application/json");
                            send.putExtra(Intent.EXTRA_STREAM, uri);
                            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            Intent c = Intent.createChooser(send, "ابعت ملف فرز القنوات");
                            c.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(c);
                        } catch (Throwable t) {
                            try {
                                Intent view = new Intent(Intent.ACTION_VIEW);
                                view.setDataAndType(uri, "application/json");
                                view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                                startActivity(view);
                            } catch (Throwable ignored) {}
                        }
                    }
                });

                return "{\"ok\":true,\"name\":\"" + name + "\",\"path\":\""
                        + f.getAbsolutePath().replace("\"", " ") + "\",\"downloads\":" + inDownloads + "}";
            } catch (Throwable t) {
                String m = String.valueOf(t.getMessage()).replace("\"", " ").replace("\\", " ");
                return "{\"ok\":false,\"error\":\"" + m + "\"}";
            }
        }
    }
}
