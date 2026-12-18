package com.kumar.texforever;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "PrintPlugin")
public class PrintPlugin extends Plugin {

    private WebView printWebView; // GC ஆகாம இருக்க field-ல வைக்கிறோம்

    // Android system print (A4)
    @PluginMethod
    public void printHtml(PluginCall call) {
        final String html = call.getString("html", "");
        final String jobName = call.getString("jobName", "TexForever Print");

        if (html == null || html.isEmpty()) {
            call.reject("Print செய்ய HTML இல்லை");
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                final android.view.ViewGroup root =
                        (android.view.ViewGroup) getActivity().getWindow().getDecorView();

                // முந்தைய print WebView இருந்தா எடுத்துடு
                if (printWebView != null) {
                    try { root.removeView(printWebView); } catch (Exception ignore) {}
                    try { printWebView.destroy(); } catch (Exception ignore) {}
                }

                printWebView = new WebView(getActivity());
                printWebView.getSettings().setJavaScriptEnabled(true);

                // Screen-ல attach பண்ணாத WebView-ல onPageFinished வராது.
                // 1x1 size-ல blank page வரலாம் -> screen size-ல attach பண்ணி, screen-க்கு வெளியே தள்ளுறோம்
                android.util.DisplayMetrics dm = getActivity().getResources().getDisplayMetrics();
                android.widget.FrameLayout.LayoutParams lp =
                        new android.widget.FrameLayout.LayoutParams(dm.widthPixels, dm.heightPixels);
                printWebView.setTranslationX(-2f * dm.widthPixels);
                root.addView(printWebView, lp);

                final boolean[] started = {false};
                final android.os.Handler handler = new android.os.Handler(android.os.Looper.getMainLooper());

                final Runnable doPrint = new Runnable() {
                    @Override
                    public void run() {
                        if (started[0]) return; // ஒரே முறை மட்டும் print
                        started[0] = true;
                        try {
                            PrintManager pm = (PrintManager) getActivity()
                                    .getSystemService(Context.PRINT_SERVICE);
                            if (pm == null) {
                                call.reject("Print service கிடைக்கவில்லை");
                                return;
                            }

                            PrintAttributes attrs = new PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .setResolution(new PrintAttributes.Resolution("r1", "print", 600, 600))
                                    .setMinMargins(new PrintAttributes.Margins(400, 400, 400, 400))
                                    .build();

                            pm.print(jobName, printWebView.createPrintDocumentAdapter(jobName), attrs);
                            call.resolve();
                        } catch (Exception e) {
                            call.reject("Print error: " + e.getMessage());
                        }
                    }
                };

                printWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        // render ஆக சிறிது நேரம் கொடுத்து print
                        handler.postDelayed(doPrint, 1200);
                    }
                });

                // onPageFinished வராட்டியும் 5 sec-ல print ஆகும்
                handler.postDelayed(doPrint, 5000);

                printWebView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            } catch (Exception e) {
                call.reject("Print init error: " + e.getMessage());
            }
        });
    }

    // Wi-Fi printer-க்கு நேரடியாக raw data (dialog இல்லை)
    @PluginMethod
    public void printRawWifi(PluginCall call) {
        String ip = call.getString("ip", "");
        int port = call.getInt("port", 9100);
        String data = call.getString("data", "");

        new Thread(() -> {
            try (Socket socket = new Socket()) {
                socket.connect(new InetSocketAddress(ip, port), 5000);
                OutputStream out = socket.getOutputStream();
                out.write(data.getBytes(StandardCharsets.UTF_8));
                out.flush();
                call.resolve();
            } catch (Exception e) {
                call.reject("Printer error: " + e.getMessage());
            }
        }).start();
    }
}
