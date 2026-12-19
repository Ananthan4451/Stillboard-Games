package app.stillboard.solo;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class TableActivity extends Activity {
    private WebView table;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        table = new WebView(this);
        int background = Color.rgb(9, 11, 10);
        table.setBackgroundColor(background);
        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(background);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            table.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        table.getSettings().setJavaScriptEnabled(true);
        table.getSettings().setDomStorageEnabled(true);
        table.getSettings().setAllowContentAccess(false);
        table.getSettings().setAllowFileAccessFromFileURLs(false);
        table.getSettings().setAllowUniversalAccessFromFileURLs(false);
        table.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return true; }
        });
        setContentView(table);
        table.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onBackPressed() {
        table.evaluateJavascript("window.tableBack ? tableBack() : false", result -> {
            if (!"true".equals(result)) finish();
        });
    }
}
