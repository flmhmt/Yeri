package tr.yeri.studio;

import java.io.*;
import java.net.*;
import java.util.*;
import org.json.*;
import org.jsoup.Jsoup;
import org.jsoup.nodes.*;

class Product {
  byte[] bytes;
  String mime;
  long until = System.currentTimeMillis() + 18000;
  JSONObject meta = new JSONObject();

  static Product read(String url) throws Exception {
    Product p = new Product();
    p.get(new URL(url), true, 0);
    return p;
  }

  void get(URL url, boolean page, int hop) throws Exception {
    if (System.currentTimeMillis() > until
        || hop > 6
        || !url.getProtocol().equals("https")
        || url.getUserInfo() != null
        || (url.getPort() != -1 && url.getPort() != 443)
        || url.getHost().isEmpty()) throw new IOException();
    for (InetAddress ip : InetAddress.getAllByName(url.getHost())) {
      int x = ip.getAddress()[0] & 255;
      if (ip.isAnyLocalAddress()
          || ip.isLoopbackAddress()
          || ip.isLinkLocalAddress()
          || ip.isSiteLocalAddress()
          || ip.isMulticastAddress()
          || (ip instanceof Inet6Address && x >= 252)
          || (ip instanceof Inet4Address && x == 100 && (ip.getAddress()[1] & 192) == 64))
        throw new IOException();
    }
    HttpURLConnection con = (HttpURLConnection) url.openConnection();
    con.setInstanceFollowRedirects(false);
    con.setConnectTimeout(4200);
    con.setRequestProperty(
        "Accept", page ? "text/html,application/xhtml+xml,image/*,*/*;q=0.8" : "image/*,*/*;q=0.8");
    con.setRequestProperty("Accept-Language", "tr-TR,tr;q=0.9,en;q=0.6");
    con.setReadTimeout(9000);
    con.setRequestProperty(
        "User-Agent",
        "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36");
    try {
      int code = con.getResponseCode();
      if (code >= 300 && code < 400) {
        get(new URL(url, con.getHeaderField("Location")), page, hop + 1);
        return;
      }
      if (code != 200) throw new IOException();
      mime = String.valueOf(con.getContentType()).split(";")[0].toLowerCase(Locale.ROOT);
      boolean html = page && (mime.equals("text/html") || mime.equals("application/xhtml+xml"));
      int max = html ? 8000000 : 25000000;
      try (InputStream in = con.getInputStream();
          ByteArrayOutputStream out = new ByteArrayOutputStream()) {
        byte[] b = new byte[16384];
        int n;
        while ((n = in.read(b)) != -1) {
          if (out.size() + n > max) throw new IOException();
          out.write(b, 0, n);
        }
        bytes = out.toByteArray();
      }
      if (html) {
        Set<String> urls = images(url);
        int tries = 0;
        for (String ref : urls) {
          if (ref.trim().isEmpty() || ref.startsWith("data:")) continue;
          if (tries++ >= 6) break;
          try {
            get(new URL(url, ref.trim()), false, hop + 1);
            return;
          } catch (IOException ignored) {
          }
        }
        throw new IOException();
      }
      if (bytes.length > 12
          && bytes[0] == 103
          && bytes[1] == 108
          && bytes[2] == 84
          && bytes[3] == 70) {
        meta.put("glb", true);
        mime = "model/gltf-binary";
      } else if (!mime.matches("image/(jpeg|png|webp|avif|gif)")) throw new IOException();
    } finally {
      con.disconnect();
    }
  }

  Set<String> images(URL url) throws Exception {
    Document d = Jsoup.parse(new ByteArrayInputStream(bytes), null, url.toString());
    for (Element el : d.select("script[type=application/ld+json]"))
      try {
        parse(new JSONTokener(el.data()).nextValue(), 0);
      } catch (Exception ignored) {
      }
    Set<String> urls = new LinkedHashSet<>();
    urls.add(meta.optString("image"));
    for (Element el :
        d.select(
            "meta[property=og:image],meta[property=og:image:secure_url],meta[name=twitter:image],meta[property=twitter:image],meta[itemprop=image],link[rel=image_src],link[as=image]"))
      urls.add(el.hasAttr("content") ? el.attr("content") : el.attr("href"));
    for (Element el :
        d.select(
            "img[itemprop=image],main img,img[class*=product],img[id*=product],picture img,article"
                + " img,img[fetchpriority=high]")) {
      for (String attr :
          new String[] {"data-zoom-image", "data-src", "data-original", "src", "srcset"}) {
        String ref = el.attr(attr).trim().split(" ")[0];
        if (!ref.toLowerCase(Locale.ROOT).matches(".*(logo|sprite|placeholder|icon|pixel|blank).*"))
          urls.add(ref);
      }
      if (urls.size() > 50) break;
    }

    urls.remove("");
    return urls;
  }

  void parse(Object o, int level) throws Exception {
    if (level > 7) return;
    if (o instanceof JSONArray) {
      JSONArray a = (JSONArray) o;
      for (int i = 0; i < Math.min(24, a.length()); i++) parse(a.get(i), level + 1);
    }
    if (!(o instanceof JSONObject)) return;
    JSONObject j = (JSONObject) o;
    if (j.optString("@type").contains("Product")
        || j.optString("@type").contains("IndividualProduct")) {
      Object im = j.opt("image");
      if (im instanceof JSONArray) im = ((JSONArray) im).opt(0);
      if (im instanceof JSONObject) im = ((JSONObject) im).opt("url");
      if (im instanceof String) meta.put("image", im);
      for (String k : new String[] {"width", "height", "depth"}) {
        JSONObject q = j.optJSONObject(k);
        if (q == null) continue;
        String u = q.optString("unitCode", q.optString("unitText")).toLowerCase(Locale.ROOT);
        double mult =
            u.matches("cm|cmt")
                ? 1
                : u.matches("mmt|mm")
                    ? .1
                    : u.matches("m|mtr") ? 100 : u.matches("inch|in|inh") ? 2.54 : 0;
        double value = q.optDouble("value") * mult;
        if (value > 0 && value <= 2000) meta.put(k, Math.round(value * 100) / 100d);
      }
    }
    parse(j.opt("@graph"), level + 1);
    parse(j.opt("mainEntity"), level + 1);
    parse(j.opt("itemListElement"), level + 1);
    parse(j.opt("item"), level + 1);
  }
}
