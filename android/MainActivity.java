package io.github.npdevil007.sketchbook;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;

public class MainActivity extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private WebView web;
    private File pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        pending = new File(getCacheDir(), "pending-export");
        web = new WebView(this);
        web.setBackgroundColor(0xff163f39);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ROOT)) {
                    String asset = url.substring(ROOT.length());
                    if (asset.equals("fonts/Kalam.ttf")) {
                        try { return new WebResourceResponse("font/ttf", null, getAssets().open(asset)); }
                        catch (IOException ignored) {}
                    }
                    if (asset.matches("[a-zA-Z0-9]+[.](js|html|css|png|webmanifest)")) {
                        String mime = asset.endsWith(".js") ? "application/javascript" :
                            asset.endsWith(".css") ? "text/css" :
                            asset.endsWith(".png") ? "image/png" :
                            asset.endsWith(".webmanifest") ? "application/manifest+json" : "text/html";
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(asset));
                        } catch (IOException ignored) {}
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        web.addJavascriptInterface(new Exporter(), "SketchAndroid");
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            android.widget.FrameLayout container = new android.widget.FrameLayout(this);
            container.addView(web);
            setContentView(container);
            container.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                    | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
        }
        else setContentView(web);
        web.loadUrl(ROOT + "index.html");
    }

    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show());
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("typeof goHome === 'function' && goHome()", value -> {
            if (!"true".equals(value)) finish();
        });
    }

    public class Exporter {
        @JavascriptInterface public void savePdf(String title, String body, String font) {
            try {
                android.graphics.Typeface face = "Kalam".equals(font)
                    ? android.graphics.Typeface.createFromAsset(getAssets(), "fonts/Kalam.ttf")
                    : android.graphics.Typeface.create(font, android.graphics.Typeface.NORMAL);
                NotePdf.write(pending, title, body, face);
                chooseFile(title.replace('/', '-') + ".pdf", "application/pdf");
            } catch (Exception e) {
                message("Could not prepare PDF");
            }
        }

        @JavascriptInterface public void save(String name, String data) {
            try (OutputStream out = new FileOutputStream(pending)) {
                out.write(Base64.decode(data, Base64.DEFAULT));
            } catch (Exception e) {
                message("Could not prepare PNG");
                return;
            }
            chooseFile(name, "image/png");
        }

        private void chooseFile(String name, String mime) {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType(mime)
                    .putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(intent, 1); }
                catch (android.content.ActivityNotFoundException e) { message("No document picker found"); }
            });
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != 1) return;
        if (result != RESULT_OK || data == null || data.getData() == null) {
            pending.delete();
            return;
        }
        new Thread(() -> {
            try (InputStream in = new FileInputStream(pending);
                 OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                byte[] buffer = new byte[16384];
                int read;
                while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
            } catch (Exception e) {
                message("Could not save file");
                return;
            } finally { pending.delete(); }
            message("File saved");
        }).start();
    }
}
