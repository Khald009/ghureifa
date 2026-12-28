package com.instinct.ghureifa;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** Reads the latest GitHub release without going through the WebView (no CORS, real HTTP codes). */
public class UpdateCheck {
    static final String API = "https://api.github.com/repos/Khald009/ghureifa";

    static String run() {
        JSONObject out = new JSONObject();
        try {
            String[] urls = {API + "/releases/latest", API + "/releases?per_page=1"};
            int lastCode = 0;
            String lastBody = "";
            for (int i = 0; i < urls.length; i++) {
                HttpURLConnection c = (HttpURLConnection) new URL(urls[i]).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(20000);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setRequestProperty("User-Agent", "rewaaq-android");
                lastCode = c.getResponseCode();
                lastBody = read(c);
                if (lastCode == 200) {
                    JSONObject rel;
                    String body = lastBody.trim();
                    if (body.startsWith("[")) {
                        JSONArray arr = new JSONArray(body);
                        if (arr.length() == 0) continue;
                        rel = arr.getJSONObject(0);
                    } else {
                        rel = new JSONObject(body);
                    }
                    String tag = rel.optString("tag_name", "");
                    String url = "";
                    long size = 0;
                    JSONArray assets = rel.optJSONArray("assets");
                    if (assets != null) {
                        for (int a = 0; a < assets.length(); a++) {
                            JSONObject as = assets.getJSONObject(a);
                            if (as.optString("name", "").toLowerCase().endsWith(".apk")) {
                                url = as.optString("browser_download_url", "");
                                size = as.optLong("size", 0);
                                break;
                            }
                        }
                    }
                    return out.put("ok", true).put("tag", tag).put("url", url)
                            .put("size", size).put("source", i == 0 ? "latest" : "list")
                            .put("http", 200).toString();
                }
                if (lastCode != 404 && lastCode != 403) break;
            }
            return out.put("ok", false).put("http", lastCode)
                    .put("error", lastCode == 403 ? "جيت هَب رافض الطلب (403) — غالبًا حد الطلبات" : "HTTP " + lastCode).toString();
        } catch (Exception e) {
            try {
                return out.put("ok", false).put("http", 0).put("error", String.valueOf(e.getMessage())).toString();
            } catch (Exception x) {
                return "{\"ok\":false,\"error\":\"unknown\"}";
            }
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
}
