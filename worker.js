const MODEL_PATH = "/onnx-community/Kokoro-82M-ONNX/resolve/main/";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range, Content-Type",
    "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, ETag",
    "Cache-Control": "public, max-age=86400"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/hf/")) {
      let upstreamPath = url.pathname.slice(3);
      // Accept the legacy path emitted by kokoro-js 1.2.1 for voice embeddings,
      // but serve the matching file from the canonical current model repository.
      const LEGACY_MODEL_PATH = "/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/";
      if (upstreamPath.startsWith(LEGACY_MODEL_PATH)) {
        upstreamPath = MODEL_PATH + upstreamPath.slice(LEGACY_MODEL_PATH.length);
      }
      if (!upstreamPath.startsWith(MODEL_PATH)) {
        return new Response("Model proxy only serves the configured public Kokoro model.", {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8", ...corsHeaders(url.origin) }
        });
      }

      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders(url.origin) });
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed", {
          status: 405,
          headers: { Allow: "GET, HEAD, OPTIONS", ...corsHeaders(url.origin) }
        });
      }

      const upstream = new URL("https://huggingface.co");
      upstream.pathname = upstreamPath;
      upstream.search = url.search;

      const headers = new Headers(request.headers);
      for (const name of ["host", "origin", "cookie", "authorization", "referer"]) headers.delete(name);
      const init = { method: request.method, headers, redirect: "follow" };
      if (!headers.has("range")) init.cf = { cacheEverything: true, cacheTtl: 86400 };

      try {
        const response = await fetch(upstream.toString(), init);
        const out = new Headers(response.headers);
        for (const [key, value] of Object.entries(corsHeaders(url.origin))) out.set(key, value);
        out.delete("Set-Cookie");
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: out
        });
      } catch (error) {
        return new Response(`Unable to retrieve Kokoro model asset: ${error.message}`, {
          status: 502,
          headers: { "Content-Type": "text/plain; charset=utf-8", ...corsHeaders(url.origin) }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
