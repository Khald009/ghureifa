package com.instinct.ghureifa;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.security.SecureRandom;

/** Google OAuth (PKCE, system browser) + YouTube subscriptions calls. */
public class GoogleApi {
    static final String CLIENT_ID = "257772641475-qf9crau97l1ev89hbu1rp1tkvji3q5vn.apps.googleusercontent.com";
    /* Two legal custom-scheme forms for an Android client. Google only accepts
       them when "Enable custom URI scheme" is ticked in the client's Advanced
       Settings, so both are registered in the manifest and the choice is stored. */
    static final String REDIRECT_PKG = "com.instinct.ghureifa:/oauth2redirect";
    static final String REDIRECT_CID = "com.googleusercontent.apps.257772641475-qf9crau97l1ev89hbu1rp1tkvji3q5vn:/oauth2redirect";
    static final String SCOPE = "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube";

    private final SharedPreferences prefs;

    GoogleApi(Context c) {
        prefs = c.getSharedPreferences("rewaaq_google", Context.MODE_PRIVATE);
    }

    /* ---------- pkce helpers ---------- */
    static String b64url(byte[] b) {
        return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP);
    }

    static String random(int n) {
        byte[] b = new byte[n];
        new SecureRandom().nextBytes(b);
        return b64url(b);
    }

    static String challenge(String verifier) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return b64url(md.digest(verifier.getBytes("US-ASCII")));
        } catch (Exception e) {
            return "";
        }
    }

    /** Which custom-scheme form to use: "pkg" (default) or "cid". */
    String redirectVariant() {
        String v = prefs.getString("redirectKind", "pkg");
        return "cid".equals(v) ? "cid" : "pkg";
    }

    void setRedirectVariant(String v) {
        prefs.edit().putString("redirectKind", "cid".equals(v) ? "cid" : "pkg").apply();
    }

    String redirectUri() {
        return "cid".equals(redirectVariant()) ? REDIRECT_CID : REDIRECT_PKG;
    }

    String authUrl() {
        String verifier = random(48);
        String state = random(12);
        String redirect = redirectUri();
        prefs.edit().putString("verifier", verifier).putString("state", state)
             .putString("redirect", redirect).apply();
        return "https://accounts.google.com/o/oauth2/v2/auth"
                + "?client_id=" + enc(CLIENT_ID)
                + "&redirect_uri=" + enc(redirect)
                + "&response_type=code"
                + "&scope=" + enc(SCOPE)
                + "&code_challenge=" + enc(challenge(verifier))
                + "&code_challenge_method=S256"
                + "&access_type=offline&prompt=consent"
                + "&state=" + enc(state);
    }

    static String enc(String s) {
        try { return URLEncoder.encode(s, "UTF-8"); } catch (Exception e) { return s; }
    }

    /** Exchange the redirect for tokens. Returns null on success, else an error string. */
    String finish(String redirectUri) {
        try {
            Uri u = Uri.parse(redirectUri);
            String code = u.getQueryParameter("code");
            String state = u.getQueryParameter("state");
            if (code == null) {
                String gerr = u.getQueryParameter("error");
                if (gerr != null) {
                    String gd = u.getQueryParameter("error_description");
                    return "جوجل رفض: " + gerr + (gd != null ? " — " + gd : "");
                }
                return "اتلغى تسجيل الدخول";
            }
            if (state == null || !state.equals(prefs.getString("state", ""))) return "حصلت مشكلة في التحقق (state)";
            String body = "grant_type=authorization_code"
                    + "&code=" + enc(code)
                    + "&client_id=" + enc(CLIENT_ID)
                    + "&redirect_uri=" + enc(prefs.getString("redirect", redirectUri()))
                    + "&code_verifier=" + enc(prefs.getString("verifier", ""));
            JSONObject j = postForm("https://oauth2.googleapis.com/token", body);
            if (j == null) return "مفيش اتصال بجوجل وقت تبادل الكود";
            if (j.has("error")) {
                String e = j.optString("error", "");
                String d = j.optString("error_description", "");
                return "جوجل رفض الكود: " + e + (d.length() > 0 ? " — " + d : "");
            }
            saveTokens(j);
            return null;
        } catch (Exception e) {
            return String.valueOf(e.getMessage());
        }
    }

    void saveTokens(JSONObject j) {
        SharedPreferences.Editor e = prefs.edit();
        if (j.has("access_token")) e.putString("access", j.optString("access_token"));
        if (j.has("refresh_token")) e.putString("refresh", j.optString("refresh_token"));
        long exp = System.currentTimeMillis() + (j.optLong("expires_in", 3600) * 1000L) - 60000;
        e.putLong("exp", exp).apply();
    }

    boolean connected() {
        return prefs.getString("refresh", "").length() > 0 || prefs.getString("access", "").length() > 0;
    }

    void signOut() {
        String tok = prefs.getString("refresh", "");
        if (tok.length() == 0) tok = prefs.getString("access", "");
        prefs.edit().clear().apply();
        if (tok.length() > 0) {
            try { postForm("https://oauth2.googleapis.com/revoke", "token=" + enc(tok)); } catch (Exception ignored) {}
        }
    }

    String token() {
        String access = prefs.getString("access", "");
        long exp = prefs.getLong("exp", 0);
        if (access.length() > 0 && System.currentTimeMillis() < exp) return access;
        String refresh = prefs.getString("refresh", "");
        if (refresh.length() == 0) return "";
        try {
            JSONObject j = postForm("https://oauth2.googleapis.com/token",
                    "grant_type=refresh_token&refresh_token=" + enc(refresh) + "&client_id=" + enc(CLIENT_ID));
            if (j == null || j.has("error")) return "";
            saveTokens(j);
            return prefs.getString("access", "");
        } catch (Exception e) {
            return "";
        }
    }

    /* ---------- http ---------- */
    static JSONObject postForm(String url, String body) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setConnectTimeout(20000);
            c.setReadTimeout(25000);
            c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes("UTF-8"));
            os.close();
            String text = read(c);
            return new JSONObject(text);
        } catch (Exception e) {
            return null;
        }
    }

    static String read(HttpURLConnection c) {
        try {
            InputStream in = c.getResponseCode() >= 400 ? c.getErrorStream() : c.getInputStream();
            if (in == null) return "";
            BufferedReader r = new BufferedReader(new InputStreamReader(in, "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
            r.close();
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    JSONObject call(String method, String url, String body) {
        String tok = token();
        if (tok.length() == 0) return null;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setRequestMethod(method);
            c.setConnectTimeout(20000);
            c.setReadTimeout(25000);
            c.setRequestProperty("Authorization", "Bearer " + tok);
            if (body != null) {
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "application/json");
                OutputStream os = c.getOutputStream();
                os.write(body.getBytes("UTF-8"));
                os.close();
            }
            String text = read(c);
            int code = c.getResponseCode();
            if (code == 204) return new JSONObject().put("ok", true);
            JSONObject j = text.length() == 0 ? new JSONObject() : new JSONObject(text);
            if (code >= 400) j.put("httpError", code);
            return j;
        } catch (Exception e) {
            return null;
        }
    }

    /* ---------- youtube ---------- */
    JSONObject subscriptions() {
        JSONArray out = new JSONArray();
        try {
        String page = "";
        int guard = 0;
        while (guard++ < 20) {
            String url = "https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50"
                    + (page.length() > 0 ? "&pageToken=" + enc(page) : "");
            JSONObject j = call("GET", url, null);
            if (j == null) return err("مفيش نت");
            if (j.has("httpError")) return err(j.optInt("httpError") == 401 ? "التوكن انتهى — سجّل دخول تاني" : "يوتيوب رفض الطلب");
            JSONArray items = j.optJSONArray("items");
            if (items != null) {
                for (int i = 0; i < items.length(); i++) {
                    JSONObject it = items.optJSONObject(i);
                    JSONObject sn = it.optJSONObject("snippet");
                    JSONObject rid = sn == null ? null : sn.optJSONObject("resourceId");
                    if (rid == null) continue;
                    out.put(new JSONObject()
                            .put("subId", it.optString("id"))
                            .put("channelId", rid.optString("channelId"))
                            .put("title", sn.optString("title")));
                }
            }
            page = j.optString("nextPageToken", "");
            if (page.length() == 0) break;
        }
        } catch (Exception e) { return err("خطأ في القراءة"); }
        try { return new JSONObject().put("ok", true).put("items", out); }
        catch (Exception e) { return err("خطأ"); }
    }

    JSONObject unsubscribe(String subId) {
        JSONObject j = call("DELETE", "https://www.googleapis.com/youtube/v3/subscriptions?id=" + enc(subId), null);
        if (j == null) return err("مفيش نت");
        if (j.has("httpError")) return err(j.optInt("httpError") == 404 ? "الاشتراك مش موجود" : "يوتيوب رفض الطلب");
        try { return new JSONObject().put("ok", true); } catch (Exception e) { return err("خطأ"); }
    }

    JSONObject subscribe(String channelId) {
        String body = "{\"snippet\":{\"resourceId\":{\"kind\":\"youtube#channel\",\"channelId\":\"" + channelId + "\"}}}";
        JSONObject j = call("POST", "https://www.googleapis.com/youtube/v3/subscriptions?part=snippet", body);
        if (j == null) return err("مفيش نت");
        if (j.has("httpError")) return err(j.optInt("httpError") == 403 ? "يوتيوب رفض الاشتراك" : "يوتيوب رفض الطلب");
        try { return new JSONObject().put("ok", true).put("subId", j.optString("id")); }
        catch (Exception e) { return err("خطأ"); }
    }

    static JSONObject err(String m) {
        try { return new JSONObject().put("ok", false).put("error", m); }
        catch (Exception e) { return new JSONObject(); }
    }
}
