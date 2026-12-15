package tr.yeri.studio;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.Uri;
import android.opengl.GLSurfaceView;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import com.google.ar.core.*;
import java.io.*;
import java.util.concurrent.*;
import org.json.*;

public class Main extends Activity {
  static final String BASE = "https://appassets.androidplatform.net/";
  WebView w;
  FrameLayout root;
  GLSurfaceView surface;
  Space space;
  Session session;
  boolean install, active, foreground, resumed, wantAR;
  PermissionRequest request;
  ValueCallback<Uri[]> picker;
  ExecutorService worker = Executors.newSingleThreadExecutor();
  volatile Product file;
  volatile String token = "";

  void js(String s) {
    runOnUiThread(
        () -> {
          if (!isDestroyed()) w.evaluateJavascript(s, null);
        });
  }

  void signal(String key, String s) {
    js("window.notice&&notice(" + JSONObject.quote(key) + "," + JSONObject.quote(s) + ")");
  }

  public void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(0xff191b19);
    getWindow().setNavigationBarColor(0xff191b19);
    root = new FrameLayout(this);
    w = new WebView(this);
    root.addView(w);
    setContentView(root);
    w.setBackgroundColor(0);
    WebSettings c = w.getSettings();
    c.setJavaScriptEnabled(true);
    c.setDomStorageEnabled(true);
    c.setMediaPlaybackRequiresUserGesture(false);
    c.setAllowFileAccess(false);
    c.setAllowContentAccess(false);
    c.setGeolocationEnabled(false);
    c.setSupportMultipleWindows(false);
    w.addJavascriptInterface(new Bridge(), "Yeri");
    w.setWebViewClient(
        new WebViewClient() {
          public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
            return true;
          }

          public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String url = r.getUrl().toString();
            if (url.startsWith(BASE))
              try {
                String p = url.substring(BASE.length());
                Product f = file;
                if (f != null && p.equals(token))
                  return new WebResourceResponse(f.mime, null, new ByteArrayInputStream(f.bytes));
                if (p.matches("[a-zA-Z0-9_./-]+") && !p.contains("..")) {
                  String mime =
                      p.endsWith(".js")
                          ? "application/javascript"
                          : p.endsWith(".wasm")
                              ? "application/wasm"
                              : p.endsWith(".html")
                                  ? "text/html"
                                  : p.endsWith(".jpg")
                                      ? "image/jpeg"
                                      : p.endsWith(".css")
                                          ? "text/css"
                                          : p.endsWith(".woff2")
                                              ? "font/woff2"
                                              : "application/octet-stream";
                  return new WebResourceResponse(
                      mime, mime.startsWith("text") ? "UTF-8" : null, getAssets().open(p));
                }
              } catch (Exception ignored) {
              }
            return new WebResourceResponse(
                "text/plain", "UTF-8", 404, "Missing", null, new ByteArrayInputStream(new byte[0]));
          }
        });
    w.setWebChromeClient(
        new WebChromeClient() {
          public boolean onShowFileChooser(
              WebView web, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (picker != null) picker.onReceiveValue(null);
            picker = cb;
            Intent intent =
                new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
            intent.putExtra(
                Intent.EXTRA_ALLOW_MULTIPLE,
                params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            intent.setType(
                java.util.Arrays.toString(params.getAcceptTypes()).contains("image")
                    ? "image/*"
                    : "*/*");
            try {
              startActivityForResult(intent, 42);
            } catch (Exception e) {
              picker = null;
              cb.onReceiveValue(null);
            }
            return true;
          }

          public void onPermissionRequest(PermissionRequest r) {
            if (!r.getOrigin().toString().equals(BASE)
                && !r.getOrigin().toString().equals(BASE.substring(0, BASE.length() - 1))) {
              r.deny();
              return;
            }
            if (!java.util.Arrays.asList(r.getResources())
                .contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
              r.deny();
              return;
            }
            request = r;
            cameraPermission();
          }

          public void onPermissionRequestCanceled(PermissionRequest r) {
            if (request == r) request = null;
          }
        });
    w.loadUrl(BASE + "index.html");
  }

  void cameraPermission() {
    if (checkSelfPermission(android.Manifest.permission.CAMERA)
        != PackageManager.PERMISSION_GRANTED)
      requestPermissions(new String[] {android.Manifest.permission.CAMERA}, 7);
    else granted(true);
  }

  public void onRequestPermissionsResult(int code, String[] p, int[] g) {
    if (code == 7) granted(g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED);
  }

  void granted(boolean ok) {
    if (request != null) {
      if (ok) request.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
      else request.deny();
      request = null;
    }
    if (wantAR) {
      if (ok) openAR();
      else failAR("Kamera izni gerekli. Ayarlardan izin verebilirsin.");
    }
  }

  public void onActivityResult(int code, int result, Intent data) {
    super.onActivityResult(code, result, data);
    if (code == 42 && picker != null) {
      Uri u = result == RESULT_OK && data != null ? data.getData() : null;
      java.util.ArrayList<Uri> files = new java.util.ArrayList<>();
      if (result == RESULT_OK && data != null && data.getClipData() != null) {
        ClipData clip = data.getClipData();
        for (int i = 0; i < Math.min(7, clip.getItemCount()); i++) {
          Uri r = clip.getItemAt(i).getUri();
          if (r != null && "content".equals(r.getScheme())) files.add(r);
        }
      } else if (u != null && "content".equals(u.getScheme())) files.add(u);
      picker.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0]));
      picker = null;
    }
  }

  void openAR() {
    if (!foreground || resumed || !wantAR) return;
    try {
      if (session == null) {
        if (ArCoreApk.getInstance().requestInstall(this, !install)
            == ArCoreApk.InstallStatus.INSTALL_REQUESTED) {
          install = true;
          return;
        }
        session = new Session(this);
        Config cfg = new Config(session);
        cfg.setUpdateMode(Config.UpdateMode.LATEST_CAMERA_IMAGE);
        cfg.setFocusMode(Config.FocusMode.AUTO);
        cfg.setPlaneFindingMode(Config.PlaneFindingMode.HORIZONTAL_AND_VERTICAL);
        boolean depth = session.isDepthModeSupported(Config.DepthMode.AUTOMATIC);
        if (depth) cfg.setDepthMode(Config.DepthMode.AUTOMATIC);
        session.configure(cfg);
        surface = new GLSurfaceView(this);
        surface.setEGLContextClientVersion(2);
        space = new Space(this, session);
        space.depth = depth;
        surface.setRenderer(space);
        surface.setPreserveEGLContextOnPause(true);
        root.addView(surface, 0);
        active = true;
      }
      session.resume();
      space.lastFrame = android.os.SystemClock.uptimeMillis();
      space.busy = false;
      space.bound = false;
      resumed = true;
      surface.onResume();
      signal("ready", "");
      w.removeCallbacks(watchdog);
      w.postDelayed(watchdog, 2100);
    } catch (Exception e) {
      failAR(
          "AR başlatılamadı. Google Play AR Hizmetleri’ni kontrol et veya normal kamerayı kullan.");
    }
  }

  void failAR(String why) {
    runOnUiThread(
        () -> {
          closeAR();
          signal("arerr", why);
        });
  }

  long lastReset;
  Runnable watchdog =
      new Runnable() {
        public void run() {
          if (!foreground || !resumed || space == null) return;
          long now = android.os.SystemClock.uptimeMillis();
          if (now - space.lastFrame > 3100) {
            if (now - lastReset > 14000) {
              lastReset = now;
              pauseAR();
              openAR();
              signal("toast", "Kamera akışı yeniden başlatıldı.");
              return;
            }
            signal("stall", "");
          }
          w.postDelayed(this, 1600);
        }
      };

  void pauseAR() {
    w.removeCallbacks(watchdog);
    if (resumed) {
      surface.onPause();
      session.pause();
      resumed = false;
    }
  }

  void closeAR() {
    wantAR = false;
    install = false;
    pauseAR();
    if (surface != null) root.removeView(surface);
    surface = null;
    space = null;
    active = false;
    if (session != null) {
      Session old = session;
      session = null;
      new Thread(() -> old.close()).start();
    }
  }

  protected void onResume() {
    super.onResume();
    foreground = true;
    w.onResume();
    if (wantAR && checkSelfPermission(android.Manifest.permission.CAMERA) == 0) openAR();
  }

  protected void onPause() {
    foreground = false;
    pauseAR();
    w.onPause();
    super.onPause();
  }

  public void onBackPressed() {
    js("window.back&&back()");
  }

  public void onDestroy() {
    closeAR();
    worker.shutdownNow();
    w.destroy();
    super.onDestroy();
  }

  class Bridge {
    @JavascriptInterface
    public void roomRotation(boolean enabled) {
      runOnUiThread(() -> {
        if (!isDestroyed() && !wantAR) setRequestedOrientation(enabled
          ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
          : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
      });
    }
  

    @JavascriptInterface
    public void policy() {
      runOnUiThread(
          () -> {
            try {
              startActivity(
                  new Intent(
                      Intent.ACTION_VIEW, Uri.parse("https://policies.google.com/privacy?hl=tr")));
            } catch (Exception ignored) {
            }
          });
    }

    @JavascriptInterface
    public void leave() {
      runOnUiThread(() -> moveTaskToBack(true));
    }

    @JavascriptInterface
    public void startAR() {
      runOnUiThread(
          () -> {
            wantAR = true;
            cameraPermission();
          });
    }

    @JavascriptInterface
    public void stopAR() {
      runOnUiThread(() -> closeAR());
    }

    @JavascriptInterface
    public void restartAR() {
      runOnUiThread(
          () -> {
            if (resumed) {
              pauseAR();
              openAR();
            }
          });
    }

    @JavascriptInterface
    public void options(boolean scan, boolean mask) {
      runOnUiThread(
          () -> {
            if (space != null) {
              space.scan = scan;
              space.mask = mask;
            }
          });
    }

    @JavascriptInterface
    public void surfaceHit(int id, int plane, float x, float y, float z) {
      if (plane<=0 || !Float.isFinite(x)|| !Float.isFinite(y)|| !Float.isFinite(z)) return;
      runOnUiThread(()->{
        if (!resumed||space==null) return;
        Space.Tap p=new Space.Tap(id,0,0,false);
        p.surfaceId=plane;
        p.target=new float[]{x,y,z};
        space.request(p);
      });
    }

    @JavascriptInterface
    public void manual(int id, float x, float y, float meters) {
      runOnUiThread(
          () -> {
            if (resumed) {
              Space.Tap t = new Space.Tap(id, x, y, false);
              t.distance = meters;
              space.request(t);
            }
          });
    }

    @JavascriptInterface
    public void hit(int id, float x, float y, boolean wall) {
      runOnUiThread(
          () -> {
            if (resumed) space.request(new Space.Tap(id, x, y, wall));
          });
    }

    @JavascriptInterface
    public void remove(int id) {
      runOnUiThread(
          () -> {
            if (resumed) {
              Space s = space;
              surface.queueEvent(() -> s.remove(id));
            }
          });
    }

    @JavascriptInterface
    public void product(String url) {
      worker.execute(
          () -> {
            try {
              Product f = Product.read(url);
              token = "p" + java.util.UUID.randomUUID();
              file = f;
              f.meta.put("path", token);
              signal("product", f.meta.toString());
            } catch (Exception e) {
              signal(
                  "urlerr", "Bağlantı okunamadı. Ürün görselini indirip galeriden eklemeyi dene.");
            }
          });
    }

    @JavascriptInterface
    public void saveGLB(String raw) {
      if (raw == null || raw.length() > 34000000) {
        signal("toast", "Model dosyası çok büyük.");
        return;
      }
      worker.execute(
          () -> {
            ContentResolver cr = getContentResolver();
            Uri dest = null;
            try {
              byte[] data = android.util.Base64.decode(raw, 0);
              if (data.length < 20
                  || data[0] != 103
                  || data[1] != 108
                  || data[2] != 84
                  || data[3] != 70) throw new IOException();
              String name = "Yeri-" + System.currentTimeMillis() + ".glb";
              ContentValues values = new ContentValues();
              values.put(MediaStore.Downloads.DISPLAY_NAME, name);
              values.put(MediaStore.Downloads.RELATIVE_PATH, "Download/Yeri");
              values.put(MediaStore.Downloads.MIME_TYPE, "model/gltf-binary");
              values.put(MediaStore.Downloads.IS_PENDING, 1);
              dest = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
              try (OutputStream out = cr.openOutputStream(dest)) {
                out.write(data);
              }
              values.clear();
              values.put(MediaStore.Downloads.IS_PENDING, 0);
              cr.update(dest, values, null, null);
              signal("toast", "İndirilenler / Yeri / " + name);
            } catch (Exception e) {
              if (dest != null) cr.delete(dest, null, null);
              signal("toast", "GLB kaydedilemedi.");
            }
          });
    }

    @JavascriptInterface
    public void save(String raw, boolean ar) {
      if (raw.length() > 32000000) {
        signal("toast", "Görüntü çok büyük.");
        return;
      }
      if (!ar) {
        worker.execute(() -> write(raw, null));
        return;
      }
      runOnUiThread(
          () -> {
            try {
              Bitmap bg =
                  Bitmap.createBitmap(
                      surface.getWidth(), surface.getHeight(), Bitmap.Config.ARGB_8888);
              PixelCopy.request(
                  surface,
                  bg,
                  r -> {
                    if (r == PixelCopy.SUCCESS) worker.execute(() -> write(raw, bg));
                    else signal("toast", "Kamera görüntüsü alınamadı.");
                  },
                  new Handler(Looper.getMainLooper()));
            } catch (Exception e) {
              signal("toast", "Tekrar kaydetmeyi dene.");
            }
          });
    }
  }

  void write(String raw, Bitmap bg) {
    ContentResolver cr = getContentResolver();
    Uri u = null;
    try {
      byte[] bytes = android.util.Base64.decode(raw, 0);
      Bitmap layer = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
      if (bg != null)
        new Canvas(bg)
            .drawBitmap(layer, null, new Rect(0, 0, bg.getWidth(), bg.getHeight()), new Paint(2));
      ContentValues v = new ContentValues();
      v.put(MediaStore.Images.Media.DISPLAY_NAME, "Yeri-" + System.currentTimeMillis() + ".jpg");
      v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
      v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Yeri");
      v.put(MediaStore.Images.Media.IS_PENDING, 1);
      u = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
      try (OutputStream stream = cr.openOutputStream(u)) {
        if (!(bg == null ? layer : bg).compress(Bitmap.CompressFormat.JPEG, 96, stream))
          throw new IOException();
      }
      v.clear();
      v.put(MediaStore.Images.Media.IS_PENDING, 0);
      cr.update(u, v, null, null);
      signal("toast", "Galeriye kaydedildi · Yeri");
    } catch (Exception e) {
      if (u != null) cr.delete(u, null, null);
      signal("toast", "Görüntü kaydedilemedi.");
    }
  }
}
