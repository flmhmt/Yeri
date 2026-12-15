package tr.yeri.studio;

import static android.opengl.GLES11Ext.GL_TEXTURE_EXTERNAL_OES;
import static android.opengl.GLES20.*;

import android.opengl.GLSurfaceView;
import com.google.ar.core.*;
import java.nio.*;
import java.util.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

class Space implements GLSurfaceView.Renderer {
  static class Tap {
    int id;
    float x, y;
    boolean wall;
    float distance;
    int surfaceId;
    float[] target;

    Tap(int i, float a, float b, boolean w) {
      id = i;
      x = a;
      y = b;
      wall = w;
    }
  }

  Main app;
  Session ar;
  int tex, program, pos, uv, W, H;
  volatile Tap tap;
  boolean failed, bound;
  volatile boolean scan, mask;
  volatile long lastFrame;
  long lastPlane, stamp, dispatch, waitSince;
  int source;
  String polygons = "[]";
  final Map<Plane,Integer> planeIds = new HashMap<>();
  int lastId;
  Map<Integer, Anchor> anchors = new HashMap<>();
  FloatBuffer quad = buf(), coords = buf();

  FloatBuffer buf() {
    return ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer();
  }

  Space(Main a, Session session) {
    app = a;
    ar = session;
    quad.put(new float[] {-1, -1, 1, -1, -1, 1, 1, 1});
    quad.rewind();
  }

  synchronized void request(Tap value){tap=value;}

  void remove(int id) {
    Anchor a = anchors.remove(id);
    if (a != null) a.detach();
  }

  int shader(int kind, String code) {
    int s = glCreateShader(kind);
    glShaderSource(s, code);
    glCompileShader(s);
    return s;
  }

  public void onSurfaceCreated(GL10 gl, EGLConfig config) {
    int[] t = {0};
    glGenTextures(1, t, 0);
    tex = t[0];
    bound = false;
    glBindTexture(GL_TEXTURE_EXTERNAL_OES, tex);
    for (int p : new int[] {GL_TEXTURE_WRAP_S, GL_TEXTURE_WRAP_T})
      glTexParameteri(GL_TEXTURE_EXTERNAL_OES, p, GL_CLAMP_TO_EDGE);
    for (int p : new int[] {GL_TEXTURE_MIN_FILTER, GL_TEXTURE_MAG_FILTER})
      glTexParameteri(GL_TEXTURE_EXTERNAL_OES, p, GL_LINEAR);
    program = glCreateProgram();
    glAttachShader(
        program,
        shader(
            GL_VERTEX_SHADER,
            "attribute vec2 p,u; varying vec2 v;void main(){gl_Position=vec4(p,0.,1.);v=u;}"));
    glAttachShader(
        program,
        shader(
            GL_FRAGMENT_SHADER,
            "#extension GL_OES_EGL_image_external : require\n"
                + "precision mediump float;uniform samplerExternalOES cam;varying vec2 v;void"
                + " main(){gl_FragColor=texture2D(cam,v);}"));
    glLinkProgram(program);
    pos = glGetAttribLocation(program, "p");
    uv = glGetAttribLocation(program, "u");
    glDisable(GL_DEPTH_TEST);
  }

  public void onSurfaceChanged(GL10 gl, int w, int h) {
    W = w;
    H = h;
    glViewport(0, 0, w, h);
    ar.setDisplayGeometry(app.getWindowManager().getDefaultDisplay().getRotation(), w, h);
  }

  void drawCamera(Frame f) {
    quad.rewind();
    coords.rewind();
    f.transformCoordinates2d(
        Coordinates2d.OPENGL_NORMALIZED_DEVICE_COORDINATES,
        quad,
        Coordinates2d.TEXTURE_NORMALIZED,
        coords);
    quad.rewind();
    coords.rewind();
    glUseProgram(program);
    glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_EXTERNAL_OES, tex);
    glVertexAttribPointer(pos, 2, GL_FLOAT, false, 0, quad);
    glVertexAttribPointer(uv, 2, GL_FLOAT, false, 0, coords);
    glEnableVertexAttribArray(pos);
    glEnableVertexAttribArray(uv);
    glDrawArrays(GL_TRIANGLE_STRIP, 0, 4);
  }

  // A depth point can belong to a keyboard, a curved object or a small shelf.
  boolean place(Frame f, Tap p) {
    source = 0;
    try {
      Anchor a = null;
      if (p.surfaceId > 0) {
        Plane chosen = null;
        for (Map.Entry<Plane,Integer> entry : planeIds.entrySet()) {
          if (entry.getValue() == p.surfaceId) { chosen = entry.getKey(); break; }
        }
        if (chosen == null || p.target == null) return false;
        while (chosen.getSubsumedBy() != null) chosen = chosen.getSubsumedBy();
        if (chosen.getTrackingState() != TrackingState.TRACKING) return false;
        Pose center = chosen.getCenterPose();
        float[] local = center.inverse().transformPoint(p.target);
        if (Math.abs(local[1]) > .05f) return false;
        Pose onPlane=center.compose(Pose.makeTranslation(local[0],0,local[2]));
        if (!chosen.isPoseInPolygon(onPlane)) return false;
        a=chosen.createAnchor(onPlane);
        source=1;
      } else if (p.distance > 0) {
        float[] P = new float[16], I = new float[16], out = new float[4];
        f.getCamera().getProjectionMatrix(P, 0, .025f, 80);
        if (!android.opengl.Matrix.invertM(I, 0, P, 0)) return false;
        android.opengl.Matrix.multiplyMV(
            out, 0, I, 0, new float[] {p.x * 2 - 1, 1 - p.y * 2, -1, 1}, 0);
        float k = -p.distance / out[2];
        float[] pos =
            f.getCamera()
                .getDisplayOrientedPose()
                .transformPoint(new float[] {out[0] * k, out[1] * k, -p.distance});
        a = ar.createAnchor(Pose.makeTranslation(pos));
        source = 4;
      } else {
        HitResult best = null;
        for (HitResult h : f.hitTest(p.x * W, p.y * H)) {
          Trackable t = h.getTrackable();
          if (t.getTrackingState() != TrackingState.TRACKING || h.getDistance() < .08f) continue;
          int kind = 0;
          if (t instanceof Plane) {
            Plane plane = (Plane) t;
            if (!plane.isPoseInPolygon(h.getHitPose())) continue;
            if (p.wall != (plane.getType() == Plane.Type.VERTICAL)) continue;
            kind = 1;
          } else if (t instanceof DepthPoint) kind = 2;
          else if (t instanceof Point) kind = 3;
          if (kind == 0) continue;
          if (best == null
              || h.getDistance() < best.getDistance() - .035f
              || (kind == 1 && Math.abs(h.getDistance() - best.getDistance()) < .035f)) {
            best = h;
            source = kind;
          }
        }
        if (best == null) return false;
        a = best.createAnchor();
      }
      remove(p.id);
      anchors.put(p.id, a);
      return true;
    } catch (Exception e) {
      return false;
    }
  }

  String planes() {
    StringBuilder result = new StringBuilder("[");
    int n = 0;
    planeIds.entrySet().removeIf(e->e.getKey().getTrackingState()==TrackingState.STOPPED);
    // Build the reverse merge map once per scan update, outside the plane rendering loop.
    Map<Plane,List<Integer>> merged = new HashMap<>();
    for (Map.Entry<Plane,Integer> entry : planeIds.entrySet()) {
      Plane parent = entry.getKey().getSubsumedBy();
      if (parent == null) continue;
      Plane next;
      while ((next = parent.getSubsumedBy()) != null) parent = next;
      merged.computeIfAbsent(parent, ignored -> new ArrayList<>()).add(entry.getValue());
    }
    for (Plane p : ar.getAllTrackables(Plane.class)) {
      if (p.getTrackingState() != TrackingState.TRACKING || p.getSubsumedBy() != null) continue;
      FloatBuffer b = p.getPolygon().duplicate();
      b.rewind();
      if (b.remaining() < 6) continue;
      if (n++ > 0) result.append(',');
      if (!planeIds.containsKey(p)) planeIds.put(p,++lastId);
      result.append("{id:").append(planeIds.get(p)).append(",wall:").append(p.getType()==Plane.Type.VERTICAL);
      result.append(",merged:").append(merged.getOrDefault(p,Collections.emptyList()));
      result.append(",points:[");
      Pose pose = p.getCenterPose();
      for (int i = 0; i + 1 < b.limit(); i += 2 * Math.max(1, b.limit() / 48)) {
        if (i > 0) result.append(',');
        result.append(
            Arrays.toString(pose.transformPoint(new float[] {b.get(i), 0, b.get(i + 1)})));
      }
      result.append("]}");
      if (n >= 40) break;
    }
    return result.append(']').toString();
  }

  boolean depth;
  int count;

  String occlusion(Frame frame) {
    if (!mask || !depth || anchors.isEmpty() || count++ % 3 != 0) return "null";
    try (android.media.Image im = frame.acquireDepthImage16Bits()) {
      android.media.Image.Plane p = im.getPlanes()[0];
      ByteBuffer buf = p.getBuffer().order(ByteOrder.LITTLE_ENDIAN);
      int width = im.getWidth(),
          height = im.getHeight(),
          step = p.getPixelStride(),
          row = p.getRowStride();
      byte[] data = new byte[80 * 144 * 2];
      float u0 = coords.get(0),
          v0 = coords.get(1),
          du = coords.get(2) - u0,
          dv = coords.get(3) - v0,
          eu = coords.get(4) - u0,
          ev = coords.get(5) - v0;
      for (int j = 0, k = 0; j < 144; j++)
        for (int i = 0; i < 80; i++) {
          float x = (i + .5f) / 80, y = (j + .5f) / 144;
          int u = (int) ((u0 + du * x + eu * y) * width),
              v = (int) ((v0 + dv * x + ev * y) * height);
          int n =
              (u < 0 || v < 0 || u >= width || v >= height)
                  ? 0
                  : buf.getShort(row * v + step * u) & 65535;
          data[k++] = (byte) n;
          data[k++] = (byte) (n >> 8);
        }
      return "'" + android.util.Base64.encodeToString(data, android.util.Base64.NO_WRAP) + "'";
    } catch (Exception ignored) {
      return "null";
    }
  }

  float[] proj = new float[16], view = new float[16], m = new float[16];
  volatile boolean busy;

  public void onDrawFrame(GL10 gl) {
    if (failed) return;
    try {
      if (!bound) {
        ar.setCameraTextureName(tex);
        bound = true;
      }
      Frame f = ar.update();
      long now = android.os.SystemClock.uptimeMillis();
      if (f.getTimestamp() == 0) return;
      if (stamp != f.getTimestamp()) {
        lastFrame = now;
        stamp = f.getTimestamp();
      } else {
        drawCamera(f);
        android.os.SystemClock.sleep(12);
        return;
      }
      drawCamera(f);
      if ((busy && now - waitSince < 1300) || (tap == null && now - dispatch < 30)) return;
      if (scan && now - dispatch >= 0 && now - lastPlane > 270) {
        polygons = planes();
        lastPlane = now;
      }
      dispatch = now;
      Camera c = f.getCamera();
      boolean good = c.getTrackingState() == TrackingState.TRACKING;
      Tap p;
      synchronized(this){p=tap;tap=null;}
      int hit = 0;
      if (p != null) hit = good && place(f, p) ? p.id : -p.id;
      c.getProjectionMatrix(proj, 0, .025f, 80);
      c.getViewMatrix(view, 0);
      StringBuilder a = new StringBuilder("{");
      for (Map.Entry<Integer, Anchor> e : anchors.entrySet()) {
        Anchor anchor = e.getValue();
        if (anchor.getTrackingState() != TrackingState.TRACKING) continue;
        anchor.getPose().toMatrix(m, 0);
        if (a.length() > 1) a.append(',');
        a.append(e.getKey()).append(':').append(Arrays.toString(m));
      }
      LightEstimate le = f.getLightEstimate();
      float light = le.getState() == LightEstimate.State.VALID ? le.getPixelIntensity() : 1;
      String cmd =
          "window.frameAR&&frameAR("
              + good
              + ","
              + Arrays.toString(proj)
              + ","
              + Arrays.toString(view)
              + ","
              + a
              + "},"
              + hit
              + ","
              + light
              + ","
              + occlusion(f)
              + ","
              + source
              + ","
              + (scan ? polygons : "[]")
              + ")";
      busy = true;
      waitSince = now;
      app.runOnUiThread(
          () -> {
            if (app.space == this && app.resumed) app.w.evaluateJavascript(cmd, r -> busy = false);
            else busy = false;
          });
    } catch (Exception e) {
      failed = true;
      app.failAR("AR takibi kesildi. Kamerayı yeniden aç.");
    }
  }
}
