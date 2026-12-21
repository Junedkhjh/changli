package com.swz.changliweb;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Display;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/** Same-origin online Changli client; no JS bridge, proxy, or separate game engine. */
public final class MainActivity extends Activity {
    private static final String HOST = "swz-changli-v32.pages.dev";
    private static final Uri HOME = Uri.parse("https://" + HOST + "/?consolefps=native");
    private FrameLayout root;
    private WebView web;
    private ProgressBar progress;
    private LinearLayout errorPanel;
    private TextView errorText;

    private static boolean trusted(Uri u) {
        return u != null && "https".equalsIgnoreCase(u.getScheme())
                && HOST.equalsIgnoreCase(u.getHost()) && u.getUserInfo() == null
                && (u.getPort() == -1 || u.getPort() == 443);
    }
    private static Uri uncapped(Uri u) {
        if (!trusted(u)) return HOME;
        if (u.getQueryParameters("consolefps").size() == 1
                && "native".equals(u.getQueryParameter("consolefps"))) return u;
        Uri.Builder b = u.buildUpon().clearQuery();
        for (String k : u.getQueryParameterNames()) {
            if ("consolefps".equals(k)) continue;
            for (String v : u.getQueryParameters(k)) b.appendQueryParameter(k,v);
        }
        return b.appendQueryParameter("consolefps","native").build();
    }
    private Uri launchUri(Intent i) {
        return i != null && Intent.ACTION_VIEW.equals(i.getAction()) && trusted(i.getData())
                ? uncapped(i.getData()) : HOME;
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(12,24,28));
        setContentView(root);
        progress = new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        FrameLayout.LayoutParams bar = new FrameLayout.LayoutParams(-1,dp(3),Gravity.TOP);
        root.addView(progress,bar);
        errorPanel = new LinearLayout(this);
        errorPanel.setOrientation(LinearLayout.VERTICAL);
        errorPanel.setGravity(Gravity.CENTER);
        errorPanel.setPadding(dp(28),dp(28),dp(28),dp(28));
        errorPanel.setBackgroundColor(Color.rgb(12,24,28));
        errorText = new TextView(this);
        errorText.setTextColor(Color.WHITE);
        errorText.setTextSize(17);
        errorText.setGravity(Gravity.CENTER);
        errorPanel.addView(errorText,new LinearLayout.LayoutParams(-1,-2));
        Button retry = new Button(this);
        retry.setText("Reload Changli");
        retry.setOnClickListener(v -> open(HOME));
        errorPanel.addView(retry,new LinearLayout.LayoutParams(-2,-2));
        root.addView(errorPanel,new FrameLayout.LayoutParams(-1,-1));
        errorPanel.setVisibility(View.GONE);
        immersive();
        requestDisplayMode();
        open(launchUri(getIntent()));
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    // Preference only: Android may choose another refresh rate for power or thermal reasons.
    private void requestDisplayMode() {
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode current = d.getMode(), best = current;
        for (Display.Mode mode : d.getSupportedModes()) {
            if (mode.getPhysicalWidth() == current.getPhysicalWidth()
                && mode.getPhysicalHeight() == current.getPhysicalHeight()
                && mode.getRefreshRate() > best.getRefreshRate()) best = mode;
        }
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(p);
    }
    private void showError(String text) {
        progress.setVisibility(View.GONE);
        errorText.setText(text);
        errorPanel.setVisibility(View.VISIBLE);
        errorPanel.bringToFront();
    }
    private void open(Uri u) {
        errorPanel.setVisibility(View.GONE);
        if (web == null) createWeb();
        web.loadUrl(uncapped(u).toString());
    }
    private void createWeb() {
        WebView w = new WebView(this);
        web = w;
        w.setBackgroundColor(Color.rgb(12,24,28));
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setHorizontalScrollBarEnabled(false);
        w.setVerticalScrollBarEnabled(false);
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSafeBrowsingEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w,false);
        w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT,true);
        w.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view,int value) {
                if (view != web || errorPanel.getVisibility() == View.VISIBLE) return;
                progress.setProgress(value);
                progress.setVisibility(value < 100 ? View.VISIBLE : View.GONE);
            }
        });
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (!req.isForMainFrame()) return false;
                Uri u = req.getUrl();
                if (trusted(u)) {
                    Uri n = uncapped(u);
                    if (!n.equals(u)) { view.loadUrl(n.toString()); return true; }
                    return false;
                }
                if ("https".equalsIgnoreCase(u.getScheme()) && req.hasGesture()) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,u)); }
                    catch (ActivityNotFoundException ignored) { }
                }
                return true;
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest req,WebResourceError err) {
                if (view == web && req.isForMainFrame()) showError("Unable to open Changli. Check your connection, then reload.");
            }
            @Override public void onReceivedHttpError(WebView view,WebResourceRequest req,WebResourceResponse response) {
                if (view == web && req.isForMainFrame()) showError("Changli server returned HTTP " + response.getStatusCode() + ".");
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {
                if (view == web) {
                    root.removeView(view);
                    web = null;
                    view.destroy();
                    showError("Graphics process stopped. Reload to recover.");
                }
                return true;
            }
        });
        root.addView(w,0,new FrameLayout.LayoutParams(-1,-1));
        progress.bringToFront();
        errorPanel.bringToFront();
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (Intent.ACTION_VIEW.equals(intent.getAction()) && trusted(intent.getData())) open(launchUri(intent));
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive();
    }
    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        immersive();
        requestDisplayMode();
    }
    @Override protected void onResume() {
        super.onResume();
        if (web != null) { web.onResume(); web.resumeTimers(); }
    }
    @Override protected void onPause() {
        if (web != null) { web.onPause(); web.pauseTimers(); }
        CookieManager.getInstance().flush();
        super.onPause();
    }
    @Override public void onBackPressed() {
        if (web != null && errorPanel.getVisibility() != View.VISIBLE && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (web != null) { root.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }
}
